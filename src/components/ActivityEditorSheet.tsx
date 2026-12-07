import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BellOff, Calendar, ChevronDown, ChevronUp, Moon, Trash2, X } from 'lucide-react';
import {
  addCalendarDays,
  createAllDaySchedule,
  createTimedSchedule,
  diffCalendarDays,
  formatInstantInZone,
  schedulesOverlap,
} from '../domain/time';
import {
  applyUntouchedCategoryDuration,
  computeDurationMinutesBetween,
  computeEndFromStartAndDuration,
  computeGapEditorDefaults,
  computeInitialTimedDefaults,
  DEFAULT_INITIAL_DURATION_MINUTES,
  MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES,
  type DerivedGap,
} from '../domain/timeline';
import {
  CURRENT_SCHEMA_VERSION,
  DomainError,
  type Activity,
  type Category,
  type EntityId,
  type IanaZone,
  type ISODate,
  type Schedule,
  type Task,
} from '../domain/types';
import {
  format24HourClock,
  formatDisplayDate,
  formatDurationText,
  formatShortDayChip,
  type AppLocale,
  type AppStrings,
} from '../i18n/strings';

type TimeLengthMode = 'duration' | 'endTime';

const QUICK_DURATION_PRESETS = [15, 30, 45, 60] as const;

interface ActivityEditorSheetProps {
  isOpen: boolean;
  workspaceId: EntityId;
  zone: IanaZone;
  todayIso: ISODate;
  defaultDate: ISODate;
  editingActivity: Activity | null;
  gapContext?: DerivedGap | null;
  linkedTask?: Task;
  categories: readonly Category[];
  existingActivities: readonly Activity[];
  locale: AppLocale;
  strings: AppStrings;
  onClose: () => void;
  onDirtyChange: (isDirty: boolean) => void;
  onRevalidateActivities?: () => Promise<readonly Activity[]>;
  onSave: (activity: Activity, expectedLocalVersion?: number) => Promise<void>;
  onDelete: (activityId: EntityId, linkedTaskAction: 'keepUnscheduled' | 'deleteTask') => Promise<void>;
}

export const ActivityEditorSheet: React.FC<ActivityEditorSheetProps> = ({
  isOpen,
  workspaceId,
  zone,
  todayIso,
  defaultDate,
  editingActivity,
  gapContext,
  linkedTask,
  categories,
  existingActivities,
  locale,
  strings,
  onClose,
  onDirtyChange,
  onRevalidateActivities,
  onSave,
  onDelete,
}) => {
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const startDateInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [scheduleKind, setScheduleKind] = useState<'timed' | 'allDay'>('timed');
  const [timeLengthMode, setTimeLengthMode] = useState<TimeLengthMode>('duration');
  const [startDate, setStartDate] = useState<ISODate>(defaultDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState<ISODate>(defaultDate);
  const [endTime, setEndTime] = useState('09:30');
  const [durationMinutes, setDurationMinutes] = useState<number>(DEFAULT_INITIAL_DURATION_MINUTES);
  const [durationInputText, setDurationInputText] = useState<string>(String(DEFAULT_INITIAL_DURATION_MINUTES));
  const [allDayDays, setAllDayDays] = useState(1);

  const [hasUserEditedTime, setHasUserEditedTime] = useState(false);
  const [gapMaxMinutes, setGapMaxMinutes] = useState<number | undefined>(undefined);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  const [categoryId, setCategoryId] = useState<string>('');
  const [privateLocation, setPrivateLocation] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [busy, setBusy] = useState(true);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderOffset, setReminderOffset] = useState(15);
  const [overlapConfirmed, setOverlapConfirmed] = useState(false);
  const [revalidatedOverlaps, setRevalidatedOverlaps] = useState<readonly Activity[] | null>(null);

  const [expectedVersion, setExpectedVersion] = useState<number | undefined>(undefined);
  const [conflictLatest, setConflictLatest] = useState<Activity | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Hydrate form cleanly whenever sheet opens for create, edit, or gap-create
  useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);
    setConflictLatest(null);
    setRevalidatedOverlaps(null);
    setShowDiscardConfirm(false);
    setShowDeleteConfirm(false);
    setOverlapConfirmed(false);
    setIsDirty(false);
    onDirtyChange(false);

    if (editingActivity) {
      setTitle(editingActivity.title);
      setCategoryId(editingActivity.categoryId ?? '');
      setPrivateLocation(editingActivity.privateLocation ?? '');
      setPrivateNotes(editingActivity.privateNotes ?? '');
      setBusy(editingActivity.busy);
      setReminderEnabled(editingActivity.reminder.enabled);
      setReminderOffset(editingActivity.reminder.offsetMinutes);
      setExpectedVersion(editingActivity.localVersion ?? 1);
      setHasUserEditedTime(true);
      setGapMaxMinutes(undefined);

      if (editingActivity.schedule.kind === 'timed') {
        setScheduleKind('timed');
        setTimeLengthMode('duration');
        const displayZone = editingActivity.schedule.displayZone || zone;
        const sp = formatInstantInZone(editingActivity.schedule.start, displayZone);
        const ep = formatInstantInZone(editingActivity.schedule.end, displayZone);
        setStartDate(sp.localDate);
        setStartTime(sp.localClock);
        setEndDate(ep.localDate);
        setEndTime(ep.localClock);
        const dur =
          computeDurationMinutesBetween(
            sp.localDate,
            sp.localClock,
            ep.localDate,
            ep.localClock,
            displayZone,
          ) ?? DEFAULT_INITIAL_DURATION_MINUTES;
        setDurationMinutes(dur);
        setDurationInputText(String(dur));
        setAllDayDays(1);
        setDetailsExpanded(false);
      } else {
        setScheduleKind('allDay');
        setTimeLengthMode('duration');
        setStartDate(editingActivity.schedule.startDate);
        setAllDayDays(
          Math.max(
            1,
            diffCalendarDays(
              editingActivity.schedule.startDate,
              editingActivity.schedule.endDateExclusive,
            ),
          ),
        );
        setStartTime('09:00');
        setEndDate(editingActivity.schedule.startDate);
        setEndTime('09:30');
        setDurationMinutes(DEFAULT_INITIAL_DURATION_MINUTES);
        setDurationInputText(String(DEFAULT_INITIAL_DURATION_MINUTES));
        setDetailsExpanded(true);
      }
    } else {
      setTitle('');
      setScheduleKind('timed');
      setTimeLengthMode('duration');
      setAllDayDays(1);
      setCategoryId('');
      setPrivateLocation('');
      setPrivateNotes('');
      setBusy(true);
      setReminderEnabled(false);
      setReminderOffset(15);
      setExpectedVersion(undefined);
      setHasUserEditedTime(false);
      setDetailsExpanded(false);

      if (gapContext) {
        const gapDefaults = computeGapEditorDefaults(gapContext, DEFAULT_INITIAL_DURATION_MINUTES);
        if (gapDefaults.canSchedule) {
          setStartDate(gapDefaults.startDate);
          setStartTime(gapDefaults.startClock);
          setEndDate(gapDefaults.endDate);
          setEndTime(gapDefaults.endClock);
          setDurationMinutes(gapDefaults.durationMinutes);
          setDurationInputText(String(gapDefaults.durationMinutes));
          setGapMaxMinutes(gapDefaults.maxGapMinutes);
        } else {
          const fallback = computeInitialTimedDefaults(defaultDate, todayIso, zone);
          setStartDate(fallback.startDate);
          setStartTime(fallback.startClock);
          setEndDate(fallback.endDate);
          setEndTime(fallback.endClock);
          setDurationMinutes(fallback.durationMinutes);
          setDurationInputText(String(fallback.durationMinutes));
          setGapMaxMinutes(undefined);
        }
      } else {
        const defaults = computeInitialTimedDefaults(defaultDate, todayIso, zone);
        setStartDate(defaults.startDate);
        setStartTime(defaults.startClock);
        setEndDate(defaults.endDate);
        setEndTime(defaults.endClock);
        setDurationMinutes(defaults.durationMinutes);
        setDurationInputText(String(defaults.durationMinutes));
        setGapMaxMinutes(undefined);
      }
    }

    // Focus title cleanly without forcing disruptive mobile viewport scroll jumps
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingActivity, gapContext, defaultDate, todayIso, zone, onDirtyChange]);

  const markDirty = () => {
    if (!isDirty) {
      setIsDirty(true);
      onDirtyChange(true);
    }
  };

  // Validate candidate schedule live
  const scheduleEvaluation = useMemo((): {
    schedule: Schedule | null;
    error: string | null;
    isOvernight: boolean;
    computedDuration: number | null;
  } => {
    try {
      if (scheduleKind === 'allDay') {
        const s = createAllDaySchedule(startDate, allDayDays, zone);
        return { schedule: s, error: null, isOvernight: allDayDays > 1, computedDuration: null };
      }

      if (timeLengthMode === 'duration') {
        const parsedDur = Number(durationInputText);
        if (!Number.isFinite(parsedDur) || parsedDur < MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES) {
          return {
            schedule: null,
            error: strings.editor.validationDurationPositive,
            isOvernight: false,
            computedDuration: null,
          };
        }
      }

      const s = createTimedSchedule(startDate, startTime, endDate, endTime, zone);
      const dur = computeDurationMinutesBetween(startDate, startTime, endDate, endTime, zone);
      return {
        schedule: s,
        error: null,
        isOvernight: endDate > startDate,
        computedDuration: dur,
      };
    } catch {
      return {
        schedule: null,
        error: strings.editor.validationEndAfterStart,
        isOvernight: false,
        computedDuration: null,
      };
    }
  }, [
    scheduleKind,
    timeLengthMode,
    durationInputText,
    startDate,
    startTime,
    endDate,
    endTime,
    allDayDays,
    zone,
    strings,
  ]);

  // Live half-open overlap detection for timed blocks (all-day items stay separate)
  const liveOverlappingActivities = useMemo(() => {
    if (isSaving || !scheduleEvaluation.schedule || scheduleEvaluation.schedule.kind !== 'timed') {
      return [];
    }
    return existingActivities.filter((other) => {
      if (editingActivity && other.id === editingActivity.id) return false;
      if (other.completion === 'skipped') return false;
      if (other.schedule.kind !== 'timed') return false;
      try {
        return schedulesOverlap(scheduleEvaluation.schedule!, other.schedule);
      } catch {
        return false;
      }
    });
  }, [isSaving, scheduleEvaluation.schedule, existingActivities, editingActivity]);

  const overlappingActivities = revalidatedOverlaps ?? liveOverlappingActivities;

  const scheduleUnchangedOnEdit = useMemo(() => {
    if (!editingActivity || !scheduleEvaluation.schedule) return false;
    return JSON.stringify(editingActivity.schedule) === JSON.stringify(scheduleEvaluation.schedule);
  }, [editingActivity, scheduleEvaluation.schedule]);

  // Reset overlap confirmation whenever schedule inputs change
  useEffect(() => {
    setRevalidatedOverlaps(null);
    setOverlapConfirmed(scheduleUnchangedOnEdit);
  }, [
    liveOverlappingActivities.length,
    startDate,
    startTime,
    endDate,
    endTime,
    durationMinutes,
    scheduleKind,
    scheduleUnchangedOnEdit,
  ]);

  // Esc key closes safely with unsaved guard
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isDirty) {
          setShowDiscardConfirm(true);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isDirty, onClose]);

  if (!isOpen) return null;

  const activeCategories = categories.filter((c) => !c.archived);
  const editingArchivedCategory =
    editingActivity?.categoryId &&
    !activeCategories.some((c) => c.id === editingActivity.categoryId)
      ? categories.find((c) => c.id === editingActivity.categoryId)
      : undefined;

  const selectedCategoryObj = categories.find((c) => c.id === categoryId);

  // Keep duration & end time synchronized whenever start time changes
  const handleStartTimeChange = (nextStartTime: string) => {
    markDirty();
    setHasUserEditedTime(true);
    setStartTime(nextStartTime);

    if (!nextStartTime) return;
    try {
      if (timeLengthMode === 'duration') {
        const safeDur = Math.max(MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES, durationMinutes);
        const end = computeEndFromStartAndDuration(startDate, nextStartTime, safeDur, zone);
        setEndDate(end.endDate);
        setEndTime(end.endClock);
      } else {
        const nextDur = computeDurationMinutesBetween(
          startDate,
          nextStartTime,
          endDate,
          endTime,
          zone,
        );
        if (nextDur !== null) {
          setDurationMinutes(nextDur);
          setDurationInputText(String(nextDur));
        }
      }
    } catch {
      // live scheduleEvaluation surfaces validation error cleanly
    }
  };

  // Updating duration immediately recalculates synchronized endDate & endTime (including overnight)
  const handleDurationChange = (nextMinutes: number, rawText?: string) => {
    markDirty();
    setHasUserEditedTime(true);
    setDurationInputText(rawText ?? String(nextMinutes));

    if (!Number.isFinite(nextMinutes) || nextMinutes < MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES) {
      return;
    }
    const clamped = Math.min(1440, Math.round(nextMinutes));
    setDurationMinutes(clamped);
    try {
      const end = computeEndFromStartAndDuration(startDate, startTime, clamped, zone);
      setEndDate(end.endDate);
      setEndTime(end.endClock);
    } catch {
      // handled by scheduleEvaluation
    }
  };

  // Updating endTime immediately recalculates synchronized durationMinutes
  const handleEndTimeChange = (nextEndTime: string) => {
    markDirty();
    setHasUserEditedTime(true);
    setEndTime(nextEndTime);

    if (!nextEndTime) return;
    const nextDur = computeDurationMinutesBetween(
      startDate,
      startTime,
      endDate,
      nextEndTime,
      zone,
    );
    if (nextDur !== null) {
      setDurationMinutes(nextDur);
      setDurationInputText(String(nextDur));
    }
  };

  const handleStartDateChange = (nextDate: ISODate) => {
    markDirty();
    setHasUserEditedTime(true);
    setStartDate(nextDate);
    if (scheduleKind === 'timed' && nextDate) {
      try {
        if (timeLengthMode === 'duration') {
          const end = computeEndFromStartAndDuration(
            nextDate,
            startTime,
            Math.max(MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES, durationMinutes),
            zone,
          );
          setEndDate(end.endDate);
          setEndTime(end.endClock);
        } else {
          if (endDate < nextDate) {
            setEndDate(nextDate);
          }
          const nextDur = computeDurationMinutesBetween(
            nextDate,
            startTime,
            endDate < nextDate ? nextDate : endDate,
            endTime,
            zone,
          );
          if (nextDur !== null) {
            setDurationMinutes(nextDur);
            setDurationInputText(String(nextDur));
          }
        }
      } catch {
        // validation handled live
      }
    }
  };

  const handleEndDateChange = (nextEndDate: ISODate) => {
    markDirty();
    setHasUserEditedTime(true);
    setEndDate(nextEndDate);
    if (nextEndDate) {
      const nextDur = computeDurationMinutesBetween(
        startDate,
        startTime,
        nextEndDate,
        endTime,
        zone,
      );
      if (nextDur !== null) {
        setDurationMinutes(nextDur);
        setDurationInputText(String(nextDur));
      }
    }
  };

  const handleMakeOvernight = () => {
    markDirty();
    setHasUserEditedTime(true);
    const nextEndDate = addCalendarDays(startDate, 1);
    const nextEndTime = endTime >= startTime ? '00:30' : endTime;
    setEndDate(nextEndDate);
    setEndTime(nextEndTime);
    const nextDur = computeDurationMinutesBetween(
      startDate,
      startTime,
      nextEndDate,
      nextEndTime,
      zone,
    );
    if (nextDur !== null) {
      setDurationMinutes(nextDur);
      setDurationInputText(String(nextDur));
    }
  };

  // Selecting a category supplies untouched defaults (capped to gap if from a gap),
  // but NEVER overwrites time/duration the user explicitly edited.
  const handleCategoryChange = (nextCatId: string) => {
    markDirty();
    setCategoryId(nextCatId);
    if (!editingActivity && nextCatId) {
      const cat = categories.find((c) => c.id === nextCatId);
      if (cat) {
        if (scheduleKind === 'timed' && !hasUserEditedTime) {
          const fittedMinutes = applyUntouchedCategoryDuration(
            cat.defaultDurationMinutes,
            gapMaxMinutes,
          );
          setDurationMinutes(fittedMinutes);
          setDurationInputText(String(fittedMinutes));
          try {
            const nextEnd = computeEndFromStartAndDuration(
              startDate,
              startTime,
              fittedMinutes,
              zone,
            );
            setEndDate(nextEnd.endDate);
            setEndTime(nextEnd.endClock);
          } catch {
            // ignore
          }
        }
        setReminderEnabled(cat.defaultReminder.enabled);
        setReminderOffset(cat.defaultReminder.offsetMinutes);
      }
    }
  };

  const handleOpenDateOverride = () => {
    setDetailsExpanded(true);
    window.setTimeout(() => {
      startDateInputRef.current?.focus();
    }, 40);
  };

  const handleRequestClose = () => {
    if (isDirty) {
      setShowDiscardConfirm(true);
    } else {
      onDirtyChange(false);
      onClose();
    }
  };

  const performSave = async (overrideExpectedVersion?: number) => {
    setSubmitError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setSubmitError(strings.editor.validationTitleRequired);
      titleInputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!scheduleEvaluation.schedule) {
      setSubmitError(scheduleEvaluation.error ?? strings.editor.validationEndAfterStart);
      return;
    }
    if (overlappingActivities.length > 0 && !overlapConfirmed) {
      setSubmitError(strings.editor.validationOverlapConfirmRequired);
      return;
    }

    // Revalidate against current persisted data before save (catches concurrent edits from another tab)
    if (onRevalidateActivities && scheduleEvaluation.schedule.kind === 'timed') {
      try {
        const freshActivities = await onRevalidateActivities();
        const freshOverlaps = freshActivities.filter((other) => {
          if (editingActivity && other.id === editingActivity.id) return false;
          if (other.completion === 'skipped') return false;
          if (other.schedule.kind !== 'timed') return false;
          try {
            return schedulesOverlap(scheduleEvaluation.schedule!, other.schedule);
          } catch {
            return false;
          }
        });
        const knownIds = new Set(overlappingActivities.map((a) => a.id));
        const hasNewOverlap = freshOverlaps.some((o) => !knownIds.has(o.id));
        if (freshOverlaps.length > 0 && (!overlapConfirmed || hasNewOverlap)) {
          setRevalidatedOverlaps(freshOverlaps);
          setOverlapConfirmed(false);
          setSubmitError(strings.editor.revalidatedOverlapNotice);
          return;
        }
      } catch {
        // Proceed to repository commit which enforces storage error handling truthfully
      }
    }

    const selectedCat = categories.find((c) => c.id === categoryId);
    const id =
      editingActivity?.id ??
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `act_${crypto.randomUUID()}`
        : `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

    const candidate: Activity = {
      id,
      workspaceId,
      title: trimmedTitle,
      schedule: scheduleEvaluation.schedule,
      categoryId: categoryId || undefined,
      categoryLabelSnapshot:
        selectedCat && (!editingActivity || editingActivity.categoryId !== categoryId)
          ? selectedCat.label
          : categoryId
            ? editingActivity?.categoryLabelSnapshot ?? selectedCat?.label
            : undefined,
      categoryColorSnapshot:
        selectedCat && (!editingActivity || editingActivity.categoryId !== categoryId)
          ? selectedCat.colorToken
          : categoryId
            ? editingActivity?.categoryColorSnapshot ?? selectedCat?.colorToken
            : undefined,
      privateLocation: privateLocation.trim() || undefined,
      privateNotes: privateNotes.trim() || undefined,
      busy,
      completion: editingActivity?.completion ?? 'planned',
      origin: editingActivity?.origin,
      reminder: {
        enabled: reminderEnabled,
        offsetMinutes: Math.max(0, Math.min(1440, Math.round(reminderOffset) || 0)),
      },
      localVersion: editingActivity?.localVersion,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    setIsSaving(true);
    try {
      const verToCheck =
        overrideExpectedVersion !== undefined ? overrideExpectedVersion : expectedVersion;
      await onSave(candidate, verToCheck);
      setIsDirty(false);
      onDirtyChange(false);
      onClose();
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VERSION_CONFLICT') {
        const latest = (err.details?.current as Activity | undefined) ?? null;
        setConflictLatest(latest);
        setSubmitError(strings.editor.conflictTitle);
      } else {
        setSubmitError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadConflictLatest = () => {
    if (!conflictLatest) return;
    setTitle(conflictLatest.title);
    setPrivateLocation(conflictLatest.privateLocation ?? '');
    setPrivateNotes(conflictLatest.privateNotes ?? '');
    setBusy(conflictLatest.busy);
    setReminderEnabled(conflictLatest.reminder.enabled);
    setReminderOffset(conflictLatest.reminder.offsetMinutes);
    setCategoryId(conflictLatest.categoryId ?? '');
    setExpectedVersion(conflictLatest.localVersion ?? 1);
    if (conflictLatest.schedule.kind === 'timed') {
      setScheduleKind('timed');
      const sp = formatInstantInZone(conflictLatest.schedule.start, zone);
      const ep = formatInstantInZone(conflictLatest.schedule.end, zone);
      setStartDate(sp.localDate);
      setStartTime(sp.localClock);
      setEndDate(ep.localDate);
      setEndTime(ep.localClock);
      const dur =
        computeDurationMinutesBetween(sp.localDate, sp.localClock, ep.localDate, ep.localClock, zone) ??
        DEFAULT_INITIAL_DURATION_MINUTES;
      setDurationMinutes(dur);
      setDurationInputText(String(dur));
    } else {
      setScheduleKind('allDay');
      setStartDate(conflictLatest.schedule.startDate);
      setAllDayDays(
        Math.max(
          1,
          diffCalendarDays(
            conflictLatest.schedule.startDate,
            conflictLatest.schedule.endDateExclusive,
          ),
        ),
      );
    }
    setConflictLatest(null);
    setSubmitError(null);
  };

  const handleDeleteConfirm = async (action: 'keepUnscheduled' | 'deleteTask') => {
    if (!editingActivity) return;
    setIsSaving(true);
    try {
      await onDelete(editingActivity.id, action);
      setIsDirty(false);
      onDirtyChange(false);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSaving(false);
    }
  };

  // Compact summary hints shown on the collapsed "More details" disclosure row
  const collapsedDetailSummaryParts: string[] = [];
  if (scheduleKind === 'allDay') collapsedDetailSummaryParts.push(strings.editor.allDayOption);
  if (selectedCategoryObj) collapsedDetailSummaryParts.push(selectedCategoryObj.label);
  if (privateNotes.trim()) collapsedDetailSummaryParts.push(strings.editor.notesLabel);
  if (reminderEnabled) collapsedDetailSummaryParts.push(`${reminderOffset} ${strings.categories.minutesSuffix}`);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-editor-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] text-[var(--yompaa-text)] shadow-xl">
        {/* Sticky Header */}
        <div className="flex items-center justify-between border-b border-[var(--yompaa-border-subtle)] px-4 py-3 sm:px-5">
          <h2 id="activity-editor-title" className="text-base font-bold">
            {editingActivity ? strings.editor.editTitle : strings.editor.createTitle}
          </h2>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label={strings.common.close}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-transparent hover:bg-[var(--yompaa-surface-muted)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Unsaved discard guard */}
        {showDiscardConfirm && (
          <div className="border-b border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-4 py-3 text-sm">
            <p className="font-semibold text-[var(--yompaa-danger)]">
              {strings.editor.unsavedConfirmMessage}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsDirty(false);
                  onDirtyChange(false);
                  onClose();
                }}
                className="min-h-[44px] rounded-lg bg-[var(--yompaa-danger)] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#101820]"
              >
                {strings.editor.discardChanges}
              </button>
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3.5 py-2 text-xs font-semibold"
              >
                {strings.editor.keepEditing}
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <form
          id="activity-editor-form"
          onSubmit={(e) => {
            e.preventDefault();
            void performSave();
          }}
          className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-4"
        >
          {/* Quiet context notice when opened from a timeline gap */}
          {!editingActivity && gapContext && gapMaxMinutes !== undefined && (
            <p
              data-testid="gap-editor-context"
              className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] px-3 py-2 text-xs font-medium text-[var(--yompaa-text-muted)] tabular-nums"
            >
              {strings.editor.gapContextNotice(
                `${gapContext.startClock}–${gapContext.endClock}`,
                formatDurationText(gapMaxMinutes, locale),
              )}
            </p>
          )}

          {/* Two-tab VERSION_CONFLICT recovery panel */}
          {conflictLatest && (
            <div className="rounded-xl border border-[#FF7800] bg-[var(--yompaa-tint-orange)] p-3.5 text-sm">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#925B38] dark:text-[#FF7800]" />
                <div className="space-y-1.5">
                  <p className="font-bold">{strings.editor.conflictTitle}</p>
                  <p className="text-xs text-[var(--yompaa-text-muted)]">
                    {strings.editor.conflictBody}
                  </p>
                  <div className="rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-2.5 text-xs">
                    <span className="font-semibold">{strings.editor.conflictLatestLabel} </span>
                    <span>{conflictLatest.title}</span>
                    {conflictLatest.schedule.kind === 'timed' && (
                      <span className="ml-2 tabular-nums text-[var(--yompaa-text-muted)]">
                        {format24HourClock(conflictLatest.schedule.start, zone)}–
                        {format24HourClock(conflictLatest.schedule.end, zone)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleLoadConflictLatest}
                      className="min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-1.5 text-xs font-semibold"
                    >
                      {strings.editor.conflictLoadLatest}
                    </button>
                    <button
                      type="button"
                      onClick={() => void performSave(conflictLatest.localVersion ?? 1)}
                      className="min-h-[44px] rounded-lg bg-[var(--yompaa-action)] px-3 py-1.5 text-xs font-semibold text-[var(--yompaa-on-action)]"
                    >
                      {strings.editor.conflictKeepDraft}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 1. Primary Field: Activity Title */}
          <div>
            <label htmlFor="act-title" className="block text-sm font-semibold mb-1.5">
              {strings.editor.titleLabel}
            </label>
            <input
              ref={titleInputRef}
              id="act-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => {
                markDirty();
                setTitle(e.target.value);
              }}
              placeholder={strings.editor.titlePlaceholder}
              className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* 2. Compact Selected Date Row + Discoverable Date Override */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] px-3 py-2">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--yompaa-text-muted)]" aria-hidden="true" />
              <span className="font-semibold text-[var(--yompaa-text)] truncate">
                {formatDisplayDate(startDate, locale, zone)}
                {scheduleKind === 'timed' && endDate > startDate
                  ? ` → ${formatShortDayChip(endDate, locale, zone)}`
                  : scheduleKind === 'allDay'
                    ? ` · ${strings.editor.allDayOption}`
                    : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenDateOverride}
              className="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--yompaa-link)] hover:bg-[var(--yompaa-surface)]"
            >
              {strings.editor.changeDateButton}
            </button>
          </div>

          {/* 3. Primary Time Controls (Timed mode: Start Time + Synchronized Duration OR End Time) */}
          {scheduleKind === 'timed' && (
            <div className="space-y-3">
              {/* Synchronized Length Representation Switch */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--yompaa-text-muted)]">
                  {strings.editor.timeLengthModeLabel}
                </span>
                <div
                  className="inline-flex rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] p-0.5"
                  role="group"
                  aria-label={strings.editor.timeLengthModeLabel}
                >
                  <button
                    type="button"
                    aria-pressed={timeLengthMode === 'duration'}
                    onClick={() => setTimeLengthMode('duration')}
                    className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      timeLengthMode === 'duration'
                        ? 'bg-[var(--yompaa-surface)] text-[var(--yompaa-text)] shadow-xs'
                        : 'text-[var(--yompaa-text-muted)] hover:text-[var(--yompaa-text)]'
                    }`}
                  >
                    {strings.editor.durationModeOption}
                  </button>
                  <button
                    type="button"
                    aria-pressed={timeLengthMode === 'endTime'}
                    onClick={() => setTimeLengthMode('endTime')}
                    className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      timeLengthMode === 'endTime'
                        ? 'bg-[var(--yompaa-surface)] text-[var(--yompaa-text)] shadow-xs'
                        : 'text-[var(--yompaa-text-muted)] hover:text-[var(--yompaa-text)]'
                    }`}
                  >
                    {strings.editor.endTimeModeOption}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="act-start-time" className="block text-xs font-semibold mb-1">
                    {strings.editor.startTimeLabel}
                  </label>
                  <input
                    id="act-start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                {timeLengthMode === 'duration' ? (
                  <div>
                    <label htmlFor="act-duration-minutes" className="block text-xs font-semibold mb-1">
                      {strings.editor.durationMinutesLabel}
                    </label>
                    <input
                      id="act-duration-minutes"
                      type="number"
                      min={1}
                      max={1440}
                      inputMode="numeric"
                      value={durationInputText}
                      onChange={(e) => handleDurationChange(Number(e.target.value), e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="act-end-time" className="block text-xs font-semibold mb-1">
                      {strings.editor.endTimeLabel}
                    </label>
                    <input
                      id="act-end-time"
                      type="time"
                      value={endTime}
                      onChange={(e) => handleEndTimeChange(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                )}
              </div>

              {/* Quick Duration Presets (only in Duration mode) */}
              {timeLengthMode === 'duration' && (
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_DURATION_PRESETS.map((preset) => {
                    const active = durationMinutes === preset && Number(durationInputText) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleDurationChange(preset)}
                        className={`min-h-[40px] rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                          active
                            ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                            : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] text-[var(--yompaa-text)] hover:bg-[var(--yompaa-surface-muted)]'
                        }`}
                      >
                        {formatDurationText(preset, locale)}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* End-time overnight quick action when end <= start on same date */}
              {timeLengthMode === 'endTime' && endDate === startDate && endTime <= startTime && (
                <button
                  type="button"
                  onClick={handleMakeOvernight}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--yompaa-surface-muted)]"
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  {strings.editor.makeOvernightButton}
                </button>
              )}

              {/* Synchronized live summary (quiet text, explicit dates when overnight) */}
              {scheduleEvaluation.schedule && scheduleEvaluation.computedDuration !== null && (
                <p
                  data-testid="editor-time-summary"
                  className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--yompaa-text-muted)] tabular-nums"
                >
                  {scheduleEvaluation.isOvernight ? (
                    <>
                      <Moon className="h-3.5 w-3.5 shrink-0 text-[var(--yompaa-text)]" aria-hidden="true" />
                      <span className="font-semibold text-[var(--yompaa-text)]">
                        {strings.editor.overnightNotice(
                          `${formatShortDayChip(startDate, locale, zone)} ${startTime}`,
                          `${formatShortDayChip(endDate, locale, zone)} ${endTime}`,
                        )}
                      </span>
                    </>
                  ) : (
                    <span>
                      {startTime} – {endTime}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{formatDurationText(scheduleEvaluation.computedDuration, locale)}</span>
                </p>
              )}
            </div>
          )}

          {/* Live schedule validation error */}
          {scheduleEvaluation.error && (
            <p role="alert" className="text-xs font-semibold text-[var(--yompaa-danger)]">
              {scheduleEvaluation.error}
            </p>
          )}

          {/* Live overlap warning with explicit user choice (always visible before Save) */}
          {overlappingActivities.length > 0 && (
            <div
              role="status"
              className="rounded-xl border border-[#FF7800] bg-[var(--yompaa-tint-orange)] p-3.5 text-sm space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#925B38] dark:text-[#FF7800]" />
                <div>
                  <p className="font-bold text-xs">{strings.editor.overlapWarningTitle}</p>
                  <ul className="mt-1 list-disc pl-4 text-xs space-y-0.5">
                    {overlappingActivities.map((ov) => (
                      <li key={ov.id}>
                        <span className="font-semibold">{ov.title}</span>
                        {ov.schedule.kind === 'timed' && (
                          <span className="ml-1.5 tabular-nums text-[var(--yompaa-text-muted)]">
                            ({format24HourClock(ov.schedule.start, zone)}–
                            {format24HourClock(ov.schedule.end, zone)})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg bg-[var(--yompaa-surface)] px-3 py-2 text-xs font-semibold border border-[var(--yompaa-border)]">
                <input
                  type="checkbox"
                  checked={overlapConfirmed}
                  onChange={(e) => setOverlapConfirmed(e.target.checked)}
                  className="h-4 w-4 accent-[#0047FF]"
                />
                <span>{strings.editor.overlapConfirmCheckbox}</span>
              </label>
            </div>
          )}

          {/* 4. Progressive Disclosure: รายละเอียดเพิ่มเติม (Optional details) */}
          <div className="border-t border-[var(--yompaa-border-subtle)] pt-2">
            <button
              type="button"
              aria-expanded={detailsExpanded}
              aria-controls="activity-more-details-panel"
              data-testid="more-details-toggle"
              onClick={() => setDetailsExpanded((v) => !v)}
              className="flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-2 py-2 text-left hover:bg-[var(--yompaa-surface-muted)] transition-colors"
            >
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-[var(--yompaa-text)]">
                  {detailsExpanded
                    ? strings.editor.hideDetailsButton
                    : strings.editor.moreDetailsButton}
                </span>
                {!detailsExpanded && (
                  <span className="block truncate text-xs text-[var(--yompaa-text-muted)]">
                    {collapsedDetailSummaryParts.length > 0
                      ? collapsedDetailSummaryParts.join(' · ')
                      : strings.editor.moreDetailsHint}
                  </span>
                )}
              </div>
              {detailsExpanded ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[var(--yompaa-text-muted)]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[var(--yompaa-text-muted)]" aria-hidden="true" />
              )}
            </button>

            {detailsExpanded && (
              <div id="activity-more-details-panel" className="mt-3 space-y-4">
                {/* Schedule Kind (Timed vs All-Day) & Explicit Date Override */}
                <div className="space-y-3 rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3.5">
                  <div>
                    <span className="block text-xs font-semibold mb-1.5">
                      {strings.editor.scheduleKindLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={scheduleKind === 'timed'}
                        onClick={() => {
                          markDirty();
                          setScheduleKind('timed');
                        }}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          scheduleKind === 'timed'
                            ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                            : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] text-[var(--yompaa-text)]'
                        }`}
                      >
                        {strings.editor.timedOption}
                      </button>
                      <button
                        type="button"
                        aria-pressed={scheduleKind === 'allDay'}
                        onClick={() => {
                          markDirty();
                          setScheduleKind('allDay');
                        }}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          scheduleKind === 'allDay'
                            ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                            : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] text-[var(--yompaa-text)]'
                        }`}
                      >
                        {strings.editor.allDayOption}
                      </button>
                    </div>
                  </div>

                  {scheduleKind === 'timed' ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="act-start-date" className="block text-xs font-semibold mb-1">
                            {strings.editor.startDateLabel}
                          </label>
                          <input
                            ref={startDateInputRef}
                            id="act-start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => handleStartDateChange(e.target.value)}
                            className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-sm tabular-nums"
                          />
                        </div>
                        <div>
                          <label htmlFor="act-end-date" className="block text-xs font-semibold mb-1">
                            {strings.editor.endDateLabel}
                          </label>
                          <input
                            id="act-end-date"
                            type="date"
                            value={endDate}
                            min={startDate}
                            onChange={(e) => handleEndDateChange(e.target.value)}
                            className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-sm tabular-nums"
                          />
                        </div>
                      </div>
                      {endDate === startDate && (
                        <button
                          type="button"
                          onClick={handleMakeOvernight}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--yompaa-canvas)]"
                        >
                          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                          {strings.editor.makeOvernightButton}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="act-allday-date" className="block text-xs font-semibold mb-1">
                          {strings.editor.startDateLabel}
                        </label>
                        <input
                          ref={startDateInputRef}
                          id="act-allday-date"
                          type="date"
                          value={startDate}
                          onChange={(e) => {
                            markDirty();
                            setStartDate(e.target.value);
                          }}
                          className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="act-allday-days" className="block text-xs font-semibold mb-1">
                          {strings.editor.allDayDaysLabel}
                        </label>
                        <input
                          id="act-allday-days"
                          type="number"
                          min={1}
                          max={30}
                          value={allDayDays}
                          onChange={(e) => {
                            markDirty();
                            setAllDayDays(Math.max(1, Number(e.target.value) || 1));
                          }}
                          className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Optional Category (reuses category color/icon; uncategorized is valid) */}
                <div>
                  <label htmlFor="act-category" className="block text-xs font-semibold mb-1">
                    {strings.editor.categoryLabel}
                  </label>
                  <select
                    id="act-category"
                    value={categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2 text-sm"
                  >
                    <option value="">{strings.editor.noCategoryOption}</option>
                    {activeCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label} ({cat.defaultDurationMinutes} {strings.categories.minutesSuffix})
                      </option>
                    ))}
                    {editingArchivedCategory && (
                      <option value={editingArchivedCategory.id}>
                        {editingActivity?.categoryLabelSnapshot ?? editingArchivedCategory.label} (
                        {strings.editor.archivedCategoryTag})
                      </option>
                    )}
                  </select>
                </div>

                {/* Location & Busy flag */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="act-location" className="block text-xs font-semibold mb-1">
                      {strings.editor.locationLabel}
                    </label>
                    <input
                      id="act-location"
                      type="text"
                      maxLength={300}
                      value={privateLocation}
                      onChange={(e) => {
                        markDirty();
                        setPrivateLocation(e.target.value);
                      }}
                      placeholder={strings.editor.locationPlaceholder}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-3 py-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={busy}
                        onChange={(e) => {
                          markDirty();
                          setBusy(e.target.checked);
                        }}
                        className="h-4 w-4 accent-[#0047FF]"
                      />
                      <span>{strings.editor.busyLabel}</span>
                    </label>
                  </div>
                </div>

                {/* Private Notes */}
                <div>
                  <label htmlFor="act-notes" className="block text-xs font-semibold mb-1">
                    {strings.editor.notesLabel}
                  </label>
                  <textarea
                    id="act-notes"
                    rows={2}
                    maxLength={4000}
                    value={privateNotes}
                    onChange={(e) => {
                      markDirty();
                      setPrivateNotes(e.target.value);
                    }}
                    placeholder={strings.editor.notesPlaceholder}
                    className="w-full rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3 py-2 text-sm"
                  />
                </div>

                {/* Reminder preference with honest P1 limitation */}
                <div className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3.5 space-y-2">
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={reminderEnabled}
                      onChange={(e) => {
                        markDirty();
                        setReminderEnabled(e.target.checked);
                      }}
                      className="h-4 w-4 accent-[#0047FF]"
                    />
                    <span>{strings.editor.reminderLabel}</span>
                  </label>
                  {reminderEnabled && (
                    <div className="flex items-center gap-2">
                      <label htmlFor="act-rem-offset" className="text-xs font-semibold">
                        {strings.editor.reminderOffsetLabel}
                      </label>
                      <input
                        id="act-rem-offset"
                        type="number"
                        min={0}
                        max={1440}
                        value={reminderOffset}
                        onChange={(e) => {
                          markDirty();
                          setReminderOffset(Number(e.target.value) || 0);
                        }}
                        className="w-24 min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-1 text-sm tabular-nums"
                      />
                    </div>
                  )}
                  <p className="flex items-start gap-1.5 text-xs text-[var(--yompaa-text-muted)]">
                    <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{strings.editor.reminderHonestNote}</span>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Delete flow when editing */}
          {editingActivity && (
            <div className="pt-2 border-t border-[var(--yompaa-border-subtle)]">
              {!showDeleteConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--yompaa-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {strings.editor.deleteActivityButton}
                </button>
              ) : (
                <div className="rounded-xl border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] p-3.5 space-y-2.5">
                  <p className="text-sm font-bold text-[var(--yompaa-danger)]">
                    {strings.editor.deleteConfirmTitle}
                  </p>
                  {linkedTask ? (
                    <>
                      <p className="text-xs text-[var(--yompaa-text)]">
                        {strings.editor.deleteConfirmBody}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleDeleteConfirm('keepUnscheduled')}
                          className="min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-xs font-semibold"
                        >
                          {strings.editor.deleteKeepTask}
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleDeleteConfirm('deleteTask')}
                          className="min-h-[44px] rounded-lg bg-[var(--yompaa-danger)] px-3 py-2 text-xs font-semibold text-white dark:text-[#101820]"
                        >
                          {strings.editor.deleteWithTask}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleDeleteConfirm('keepUnscheduled')}
                        className="min-h-[44px] rounded-lg bg-[var(--yompaa-danger)] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#101820]"
                      >
                        {strings.editor.deleteConfirmAction}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3.5 py-2 text-xs font-semibold"
                      >
                        {strings.common.cancel}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3 py-2 text-xs font-semibold text-[var(--yompaa-danger)]"
            >
              {submitError}
            </p>
          )}
        </form>

        {/* Sticky Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface)] px-4 py-3 sm:px-5 rounded-b-2xl pb-safe">
          <button
            type="button"
            onClick={handleRequestClose}
            className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-sm font-semibold"
          >
            {strings.editor.cancelButton}
          </button>
          <button
            type="submit"
            form="activity-editor-form"
            disabled={isSaving}
            className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-5 py-2 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)] disabled:opacity-50"
          >
            {isSaving ? strings.editor.savingButton : strings.editor.saveButton}
          </button>
        </div>
      </div>
    </div>
  );
};
