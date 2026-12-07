import React, { useEffect, useMemo, useState } from 'react';
import { DateTime } from 'luxon';
import {
  AlertTriangle,
  BellOff,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Edit3,
  HardDrive,
  Lock,
  MapPin,
  Moon,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  addCalendarDays,
  formatInstantInZone,
  intervalsOverlap,
  localDayWindow,
  scheduleToEffectiveInterval,
} from '../domain/time';
import { deriveDayTimeline, type DerivedGap } from '../domain/timeline';
import type { Activity, Category, EntityId, IanaZone, ISODate, Task } from '../domain/types';
import {
  format24HourClock,
  formatDisplayDate,
  formatDurationText,
  formatShortDayChip,
  formatWeekdayShort,
  type AppLocale,
  type AppStrings,
} from '../i18n/strings';
import { CATEGORY_STYLE_MAP, getCategoryIcon } from './categoryTheme';

interface TodayViewProps {
  workspaceLabel: string;
  isDemoMode: boolean;
  todayIso: ISODate;
  selectedDate: ISODate;
  zone: IanaZone;
  locale: AppLocale;
  strings: AppStrings;
  activities: readonly Activity[];
  categories: readonly Category[];
  tasks: readonly Task[];
  onSelectDate: (date: ISODate) => void;
  onAddActivity: () => void;
  onAddActivityFromGap: (gap: DerivedGap) => void;
  onEditActivity: (activity: Activity) => void;
  onDuplicateActivity: (activity: Activity) => void;
  onDuplicateDay: () => void;
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
  onScheduleTask: (task: Task) => void;
  onReopenTask: (task: Task) => void;
  onResetDemo?: () => void;
  onClearDemo?: () => void;
  onExitDemo?: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  workspaceLabel,
  isDemoMode,
  todayIso,
  selectedDate,
  zone,
  locale,
  strings,
  activities,
  categories,
  tasks,
  onSelectDate,
  onAddActivity,
  onAddActivityFromGap,
  onEditActivity,
  onDuplicateActivity,
  onDuplicateDay,
  onAddTask,
  onEditTask,
  onScheduleTask,
  onReopenTask,
  onResetDemo,
  onClearDemo,
  onExitDemo,
}) => {
  // Subtle current-time context refreshed every minute when viewing Today
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showCompletedTasks, setShowCompletedTasks] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const currentLocalClock = useMemo(() => {
    const dt = DateTime.fromMillis(nowMs, { zone });
    return dt.isValid ? dt.toFormat('HH:mm') : '';
  }, [nowMs, zone]);

  // Build 7-day week window centered around selectedDate
  const weekDates = useMemo(() => {
    const startOffset = -2;
    return Array.from({ length: 7 }, (_, i) => addCalendarDays(selectedDate, startOffset + i));
  }, [selectedDate]);

  const categoryById = useMemo(() => {
    const map = new Map<EntityId, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const linkedTaskByActivityId = useMemo(() => {
    const map = new Map<EntityId, Task>();
    for (const t of tasks) {
      if (t.linkedActivityId) map.set(t.linkedActivityId, t);
    }
    return map;
  }, [tasks]);

  // Precompute scheduled activity count per day in the visible 7-day strip (never counts derived gaps)
  const countByDate = useMemo(() => {
    const counts = new Map<ISODate, number>();
    for (const date of weekDates) {
      const win = localDayWindow(date, zone);
      let count = 0;
      for (const act of activities) {
        if (act.completion === 'skipped') continue;
        if (act.schedule.kind === 'allDay') {
          if (date >= act.schedule.startDate && date < act.schedule.endDateExclusive) count++;
        } else if (intervalsOverlap(scheduleToEffectiveInterval(act.schedule), win)) {
          count++;
        }
      }
      counts.set(date, count);
    }
    return counts;
  }, [weekDates, activities, zone]);

  // Derive continuous daily timeline (scheduled activities + unscheduled gaps) dynamically
  const timeline = useMemo(
    () => deriveDayTimeline(activities, selectedDate, zone),
    [activities, selectedDate, zone],
  );

  const activeUnscheduledTasks = useMemo(
    () => tasks.filter((t) => !t.completed && !t.linkedActivityId),
    [tasks],
  );

  const activeScheduledTasks = useMemo(
    () => tasks.filter((t) => !t.completed && Boolean(t.linkedActivityId)),
    [tasks],
  );

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.completed),
    [tasks],
  );

  const hasAnyItemsOnDay = timeline.allDayItems.length > 0 || timeline.timedItems.length > 0;
  const isViewingToday = selectedDate === todayIso;

  return (
    <div className="space-y-5">
      {/* Explicit Demo Sandbox Banner — shown ONLY in isolated Demo Mode */}
      {isDemoMode && (
        <section
          aria-label={strings.today.demoBannerTitle}
          className="rounded-2xl border border-[#FF7800] bg-[var(--yompaa-tint-orange)] p-4 space-y-3"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[var(--yompaa-text)]">
              {strings.today.demoBannerTitle}
            </h2>
            <p className="text-xs text-[var(--yompaa-text-muted)]">
              {strings.today.demoBannerBody}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onExitDemo && (
              <button
                type="button"
                onClick={onExitDemo}
                className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-3.5 py-2 text-xs font-bold text-[var(--yompaa-on-action)]"
              >
                {strings.today.returnToMySchedule}
              </button>
            )}
            {onResetDemo && (
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.today.resetDemo}</span>
              </button>
            )}
            {onClearDemo && (
              <button
                type="button"
                onClick={onClearDemo}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-xs font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.today.clearDemo}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Header Row: Quiet functional heading, truthful local storage note, single primary Add CTA */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h1 className="truncate text-xl font-bold tracking-tight">{workspaceLabel}</h1>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--yompaa-text-muted)]">
              <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isDemoMode ? strings.status.demoSandboxBadge : strings.status.savedOnDevice}
              </span>
            </span>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm font-medium text-[var(--yompaa-text-muted)]">
            <span>{formatDisplayDate(selectedDate, locale, zone)}</span>
            {isViewingToday && currentLocalClock && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{strings.today.nowMarkerLabel(currentLocalClock)}</span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddActivity}
          data-testid="add-activity-btn"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--yompaa-action)] px-4 py-2.5 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{strings.today.addActivity}</span>
        </button>
      </div>

      {/* Week Navigation & Date Controls */}
      <div className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectDate(addCalendarDays(selectedDate, -7))}
              aria-label={strings.today.prevWeek}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(addCalendarDays(selectedDate, 7))}
              aria-label={strings.today.nextWeek}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {selectedDate !== todayIso && (
              <button
                type="button"
                onClick={() => onSelectDate(todayIso)}
                className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-3 py-2 text-xs font-bold hover:bg-[var(--yompaa-canvas)]"
              >
                {strings.today.returnToToday}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative inline-flex min-h-[44px] items-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-2.5 text-xs font-semibold">
              <span className="sr-only">{strings.today.pickDateLabel}</span>
              <input
                type="date"
                aria-label={strings.today.pickDateLabel}
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onSelectDate(e.target.value);
                }}
                className="bg-transparent text-xs font-semibold tabular-nums outline-none"
              />
            </label>
            {hasAnyItemsOnDay && (
              <button
                type="button"
                onClick={onDuplicateDay}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-2 text-xs font-semibold hover:bg-[var(--yompaa-surface-muted)]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.today.copyDay}</span>
              </button>
            )}
          </div>
        </div>

        {/* 7-day strip */}
        <div
          role="tablist"
          aria-label={strings.today.pickDateLabel}
          className="grid grid-cols-7 gap-1"
        >
          {weekDates.map((date) => {
            const isSelected = date === selectedDate;
            const isToday = date === todayIso;
            const count = countByDate.get(date) ?? 0;
            const dayNum = Number(date.slice(8, 10));
            return (
              <button
                key={date}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectDate(date)}
                className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition-colors ${
                  isSelected
                    ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                    : isToday
                      ? 'border-[var(--yompaa-text)] bg-[var(--yompaa-surface-muted)] text-[var(--yompaa-text)]'
                      : 'border-transparent bg-transparent text-[var(--yompaa-text)] hover:bg-[var(--yompaa-surface-muted)]'
                }`}
              >
                <span className="text-[11px] font-medium opacity-80">
                  {formatWeekdayShort(date, locale, zone)}
                </span>
                <span className="mt-0.5 text-sm font-bold tabular-nums">{dayNum}</span>
                <span
                  aria-hidden="true"
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    count > 0
                      ? isSelected
                        ? 'bg-[var(--yompaa-on-action)]'
                        : 'bg-[#0047FF] dark:bg-[#BBF500]'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Informational All-Day Section (kept separate from timed clock slots) */}
      {timeline.allDayItems.length > 0 && (
        <section aria-labelledby="section-allday-heading" className="space-y-2.5">
          <h2
            id="section-allday-heading"
            className="text-xs font-bold tracking-wide text-[var(--yompaa-text-muted)]"
          >
            {strings.today.sectionAllDay}
          </h2>
          <ul className="space-y-2">
            {timeline.allDayItems.map((act) => {
              const cat = act.categoryId ? categoryById.get(act.categoryId) : undefined;
              const colorToken = act.categoryColorSnapshot ?? cat?.colorToken;
              const style = colorToken ? CATEGORY_STYLE_MAP[colorToken] : undefined;
              const CatIcon = cat ? getCategoryIcon(cat.icon) : null;
              return (
                <li
                  key={act.id}
                  data-testid={`allday-card-${act.id}`}
                  className={`flex items-center justify-between gap-3 rounded-2xl border border-[var(--yompaa-border)] p-3.5 ${
                    style ? style.tintSurface : 'bg-[var(--yompaa-surface)]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-bold break-words">
                      {act.title}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--yompaa-text-muted)]">
                      <span>{strings.today.allDayLabel}</span>
                      {(act.categoryLabelSnapshot || cat?.label) && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--yompaa-text)]">
                          {style && <span className={`h-2 w-2 rounded-full ${style.dot}`} />}
                          {CatIcon && <CatIcon className="h-3 w-3 opacity-75" aria-hidden="true" />}
                          <span>{act.categoryLabelSnapshot ?? cat?.label}</span>
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDuplicateActivity(act)}
                      aria-label={`${strings.today.duplicateButton} ${act.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] hover:bg-[var(--yompaa-surface-muted)]"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditActivity(act)}
                      aria-label={`${strings.today.editButton} ${act.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] hover:bg-[var(--yompaa-surface-muted)]"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Continuous Chronological Timeline: Scheduled Timed Activities + Derived Unscheduled Gaps */}
      <section aria-labelledby="section-timeline-heading" className="space-y-2.5">
        <h2
          id="section-timeline-heading"
          className="text-xs font-bold tracking-wide text-[var(--yompaa-text-muted)]"
        >
          {strings.today.sectionTimeline}
        </h2>

        <ul className="space-y-2" data-testid="continuous-timeline">
          {timeline.entries.map((entry) => {
            if (entry.kind === 'gap') {
              const { gap } = entry;
              const rangeLabel = `${gap.startClock}–${gap.endClock}`;
              const durationLabel = formatDurationText(gap.durationMinutes, locale);
              const containsNow = isViewingToday && nowMs >= gap.startMs && nowMs < gap.endMs;

              return (
                <li
                  key={entry.key}
                  data-testid="timeline-gap"
                  data-gap-range={rangeLabel}
                  className="rounded-xl border border-dashed border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)]/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-[var(--yompaa-text-muted)]">
                        <span className="font-semibold text-[var(--yompaa-text)]">
                          {gap.startClock} – {gap.endClock}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{durationLabel}</span>
                        {containsNow && currentLocalClock && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--yompaa-link)]">
                              {strings.today.nowMarkerLabel(currentLocalClock)}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--yompaa-text-muted)]">
                        {strings.today.gapLabel}
                      </p>
                      {!gap.canSchedule && (
                        <p className="mt-1 text-xs font-medium text-[var(--yompaa-text-muted)]">
                          {strings.today.gapBelowMinNote}
                        </p>
                      )}
                    </div>

                    {gap.canSchedule && (
                      <button
                        type="button"
                        onClick={() => onAddActivityFromGap(gap)}
                        aria-label={strings.today.gapAddAria(rangeLabel)}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-xs font-semibold text-[var(--yompaa-text)] hover:bg-[var(--yompaa-canvas)]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{strings.today.gapAddAction}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            }

            // Scheduled timed activity row (planner presentation: no completion toggle, strikethrough, or fading)
            const act = entry.activity;
            if (act.schedule.kind !== 'timed') return null;
            const displayZone = act.schedule.displayZone || zone;
            const startParts = formatInstantInZone(act.schedule.start, displayZone);
            const endParts = formatInstantInZone(act.schedule.end, displayZone);
            const isOvernight = endParts.localDate !== startParts.localDate;
            const hasOverlap = entry.hasOverlap;

            const cat = act.categoryId ? categoryById.get(act.categoryId) : undefined;
            const colorToken = act.categoryColorSnapshot ?? cat?.colorToken;
            const style = colorToken ? CATEGORY_STYLE_MAP[colorToken] : undefined;
            const CatIcon = cat ? getCategoryIcon(cat.icon) : null;
            const linkedTask = linkedTaskByActivityId.get(act.id);

            return (
              <li
                key={entry.key}
                data-testid={`activity-card-${act.id}`}
                className={`rounded-2xl border p-4 transition-colors ${
                  hasOverlap
                    ? 'border-[#FF7800] bg-[var(--yompaa-surface)]'
                    : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    {/* Time range row — explicit dual dates when overnight */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold tabular-nums text-[var(--yompaa-text-muted)]">
                      {isOvernight ? (
                        <span className="inline-flex items-center gap-1 text-[var(--yompaa-text)]">
                          <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {formatShortDayChip(startParts.localDate, locale, displayZone)}{' '}
                          {format24HourClock(act.schedule.start, displayZone)} –{' '}
                          {formatShortDayChip(endParts.localDate, locale, displayZone)}{' '}
                          {format24HourClock(act.schedule.end, displayZone)}
                        </span>
                      ) : (
                        <span>
                          {format24HourClock(act.schedule.start, displayZone)} –{' '}
                          {format24HourClock(act.schedule.end, displayZone)}
                        </span>
                      )}
                      {(act.categoryLabelSnapshot || cat?.label) && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--yompaa-text)]">
                          {style && <span className={`h-2 w-2 rounded-full ${style.dot}`} />}
                          {CatIcon && <CatIcon className="h-3 w-3 opacity-75" aria-hidden="true" />}
                          <span>{act.categoryLabelSnapshot ?? cat?.label}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold break-words">
                      {act.title}
                    </h3>

                    {act.privateLocation && (
                      <p className="flex items-center gap-1 text-xs text-[var(--yompaa-text-muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="break-words">{act.privateLocation}</span>
                      </p>
                    )}

                    {act.privateNotes && (
                      <p className="text-xs text-[var(--yompaa-text-muted)] whitespace-pre-wrap break-words">
                        {act.privateNotes}
                      </p>
                    )}

                    {/* Compact truthful metadata row (unboxed text, zero pill clutter) */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-[var(--yompaa-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        {strings.today.privateLabel}
                      </span>
                      {linkedTask && (
                        <span className="font-medium text-[var(--yompaa-text)]">
                          {strings.today.linkedToScheduleTag}
                        </span>
                      )}
                      {act.reminder.enabled && (
                        <span className="inline-flex items-center gap-1">
                          <BellOff className="h-3 w-3" aria-hidden="true" />
                          {strings.today.reminderPrefSavedOnly}
                        </span>
                      )}
                    </div>

                    {hasOverlap && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#925B38] dark:text-[#FF7800]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{strings.today.overlapWarning}</span>
                      </p>
                    )}
                  </div>

                  {/* Explicit keyboard & touch actions (non-drag) */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDuplicateActivity(act)}
                      aria-label={`${strings.today.duplicateButton} ${act.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditActivity(act)}
                      aria-label={`${strings.today.editButton} ${act.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Quiet helper hint on an entirely empty day (no promo card, no pressure) */}
        {!hasAnyItemsOnDay && (
          <p className="text-xs text-[var(--yompaa-text-muted)] px-1">
            {isDemoMode ? strings.today.emptyDemoBody : strings.today.emptyDaySubtleHint}
          </p>
        )}
      </section>

      {/* Tasks Section */}
      <section aria-labelledby="section-tasks-heading" className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="section-tasks-heading"
            className="text-xs font-bold tracking-wide text-[var(--yompaa-text-muted)]"
          >
            {strings.today.sectionTasks}
          </h2>
          <button
            type="button"
            onClick={onAddTask}
            data-testid="add-task-btn"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-1.5 text-xs font-bold hover:bg-[var(--yompaa-surface-muted)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{strings.today.addTask}</span>
          </button>
        </div>

        {activeUnscheduledTasks.length === 0 && activeScheduledTasks.length === 0 ? (
          <p className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] px-4 py-3 text-xs text-[var(--yompaa-text-muted)]">
            {strings.today.emptyTasksBody}
          </p>
        ) : (
          <ul className="space-y-2" data-testid="unscheduled-tasks-list">
            {[...activeUnscheduledTasks, ...activeScheduledTasks].map((task) => (
              <li
                key={task.id}
                data-testid={`task-row-${task.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-semibold break-words">
                    {task.title}
                  </p>
                  {(task.linkedActivityId || task.dueDate) && (
                    <p className="text-xs text-[var(--yompaa-text-muted)]">
                      {task.linkedActivityId ? strings.today.linkedToScheduleTag : null}
                      {task.linkedActivityId && task.dueDate ? ' · ' : null}
                      {task.dueDate
                        ? `${strings.today.dueDatePrefix} ${formatShortDayChip(task.dueDate, locale, zone)}`
                        : null}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!task.linkedActivityId && (
                    <button
                      type="button"
                      onClick={() => onScheduleTask(task)}
                      aria-label={`${strings.today.scheduleTaskButton} ${task.title}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-3 py-2 text-xs font-semibold hover:bg-[var(--yompaa-canvas)]"
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{strings.today.scheduleTaskButton}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    aria-label={`${strings.today.editButton} ${task.title}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Quiet collapsible recovery disclosure for previously completed tasks (no checkboxes) */}
        {completedTasks.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              data-testid="completed-tasks-toggle"
              aria-expanded={showCompletedTasks}
              onClick={() => setShowCompletedTasks((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-semibold text-[var(--yompaa-text-muted)] hover:bg-[var(--yompaa-surface-muted)] hover:text-[var(--yompaa-text)]"
            >
              {showCompletedTasks ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{strings.today.completedTasksDisclosure(completedTasks.length)}</span>
            </button>

            {showCompletedTasks && (
              <ul className="mt-2 space-y-2" data-testid="completed-tasks-list">
                {completedTasks.map((task) => (
                  <li
                    key={task.id}
                    data-testid={`completed-task-row-${task.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold break-words">{task.title}</p>
                      {(task.linkedActivityId || task.dueDate) && (
                        <p className="text-xs text-[var(--yompaa-text-muted)]">
                          {task.linkedActivityId ? strings.today.linkedToScheduleTag : null}
                          {task.linkedActivityId && task.dueDate ? ' · ' : null}
                          {task.dueDate
                            ? `${strings.today.dueDatePrefix} ${formatShortDayChip(task.dueDate, locale, zone)}`
                            : null}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReopenTask(task)}
                        className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-xs font-semibold hover:bg-[var(--yompaa-canvas)]"
                      >
                        {strings.today.reopenTaskButton}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={`${strings.today.editButton} ${task.title}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] hover:bg-[var(--yompaa-canvas)]"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
