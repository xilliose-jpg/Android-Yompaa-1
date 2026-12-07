import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarPlus, Trash2, X } from 'lucide-react';
import { createTimedSchedule, schedulesOverlap } from '../domain/time';
import {
  CURRENT_SCHEMA_VERSION,
  type Activity,
  type EntityId,
  type IanaZone,
  type ISODate,
  type Task,
} from '../domain/types';
import { format24HourClock, type AppStrings } from '../i18n/strings';

interface TaskEditorModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit' | 'schedule';
  workspaceId: EntityId;
  defaultDate: ISODate;
  zone: IanaZone;
  editingTask: Task | null;
  existingActivities: readonly Activity[];
  strings: AppStrings;
  onClose: () => void;
  onSaveTask: (task: Task, expectedLocalVersion?: number) => Promise<void>;
  onScheduleTask: (task: Task, activity: Activity) => Promise<void>;
  onToggleTaskCompletion?: (task: Task) => Promise<void>;
  onDeleteTask: (taskId: EntityId) => Promise<void>;
}

export const TaskEditorModal: React.FC<TaskEditorModalProps> = ({
  isOpen,
  mode,
  workspaceId,
  defaultDate,
  zone,
  editingTask,
  existingActivities,
  strings,
  onClose,
  onSaveTask,
  onScheduleTask,
  onToggleTaskCompletion,
  onDeleteTask,
}) => {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [startDate, setStartDate] = useState<ISODate>(defaultDate);
  const [startTime, setStartTime] = useState('14:00');
  const [endDate, setEndDate] = useState<ISODate>(defaultDate);
  const [endTime, setEndTime] = useState('15:00');
  const [overlapConfirmed, setOverlapConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setOverlapConfirmed(false);
    setSubmitting(false);
    if (editingTask) {
      setTitle(editingTask.title);
      setDueDate(editingTask.dueDate ?? '');
    } else {
      setTitle('');
      setDueDate('');
    }
    setStartDate(defaultDate);
    setEndDate(defaultDate);
    setStartTime('14:00');
    setEndTime('15:00');
  }, [isOpen, editingTask, defaultDate, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const scheduleEval = useMemo(() => {
    if (mode !== 'schedule') return { schedule: null, overlaps: [] as Activity[], invalid: false };
    try {
      const s = createTimedSchedule(startDate, startTime, endDate, endTime, zone);
      const overlaps = existingActivities.filter(
        (a) => a.schedule.kind === 'timed' && schedulesOverlap(a.schedule, s),
      );
      return { schedule: s, overlaps, invalid: false };
    } catch {
      return { schedule: null, overlaps: [] as Activity[], invalid: true };
    }
  }, [mode, startDate, startTime, endDate, endTime, zone, existingActivities]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = title.trim();
    if (!trimmed) {
      setError(strings.editor.validationTitleRequired);
      return;
    }

    const taskId =
      editingTask?.id ??
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `task_${crypto.randomUUID()}`
        : `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

    const taskPayload: Task = {
      id: taskId,
      workspaceId,
      title: trimmed,
      dueDate: dueDate || undefined,
      completed: editingTask?.completed ?? false,
      linkedActivityId: editingTask?.linkedActivityId,
      localVersion: editingTask?.localVersion,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    if (mode === 'schedule') {
      if (!scheduleEval.schedule) {
        setError(strings.editor.validationEndAfterStart);
        return;
      }
      if (scheduleEval.overlaps.length > 0 && !overlapConfirmed) {
        setError(strings.editor.validationOverlapConfirmRequired);
        return;
      }

      const actId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `act_${crypto.randomUUID()}`
          : `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const activityPayload: Activity = {
        id: actId,
        workspaceId,
        title: trimmed,
        schedule: scheduleEval.schedule,
        busy: true,
        completion: taskPayload.completed ? 'done' : 'planned',
        reminder: { enabled: false, offsetMinutes: 10 },
        schemaVersion: CURRENT_SCHEMA_VERSION,
      };

      setSubmitting(true);
      try {
        await onScheduleTask(taskPayload, activityPayload);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await onSaveTask(taskPayload, editingTask?.localVersion);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    mode === 'schedule'
      ? strings.taskModal.scheduleTitle
      : mode === 'edit'
        ? strings.taskModal.editTitle
        : strings.taskModal.createTitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-2xl sm:rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] text-[var(--yompaa-text)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--yompaa-border-subtle)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            {mode === 'schedule' && (
              <CalendarPlus className="h-4 w-4 text-[var(--yompaa-link)]" aria-hidden="true" />
            )}
            <h2 id="task-modal-title" className="text-base font-bold">
              {heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.common.close}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--yompaa-surface-muted)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form id="task-editor-form" onSubmit={(e) => void handleSubmit(e)} className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-sm font-semibold mb-1.5">
              {strings.taskModal.titleLabel}
            </label>
            <input
              id="task-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={strings.taskModal.titlePlaceholder}
              className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          {mode !== 'schedule' ? (
            <div>
              <label htmlFor="task-due" className="block text-sm font-semibold mb-1.5">
                {strings.taskModal.dueDateLabel}
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2 text-sm tabular-nums"
              />
              <p className="mt-1.5 text-xs text-[var(--yompaa-text-muted)]">
                {strings.taskModal.dueDateHint}
              </p>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sched-start-date" className="block text-xs font-semibold mb-1">
                    {strings.editor.startDateLabel}
                  </label>
                  <input
                    id="sched-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="sched-start-time" className="block text-xs font-semibold mb-1">
                    {strings.editor.startTimeLabel}
                  </label>
                  <input
                    id="sched-start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sched-end-date" className="block text-xs font-semibold mb-1">
                    {strings.editor.endDateLabel}
                  </label>
                  <input
                    id="sched-end-date"
                    type="date"
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="sched-end-time" className="block text-xs font-semibold mb-1">
                    {strings.editor.endTimeLabel}
                  </label>
                  <input
                    id="sched-end-time"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              {scheduleEval.overlaps.length > 0 && (
                <div className="rounded-lg border border-[#FF7800] bg-[var(--yompaa-tint-orange)] p-3 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#925B38] dark:text-[#FF7800]" />
                    <div>
                      <p className="font-bold">{strings.editor.overlapWarningTitle}</p>
                      <ul className="mt-1 list-disc pl-4">
                        {scheduleEval.overlaps.map((ov) => (
                          <li key={ov.id}>
                            {ov.title}
                            {ov.schedule.kind === 'timed' && (
                              <span className="ml-1 tabular-nums">
                                ({format24HourClock(ov.schedule.start, zone)}–
                                {format24HourClock(ov.schedule.end, zone)})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 py-1.5 font-semibold">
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
            </div>
          )}

          {mode === 'edit' && editingTask && (
            <div className="space-y-2.5 pt-1 border-t border-[var(--yompaa-border-subtle)]">
              {editingTask.completed && (
                <p className="text-xs font-medium text-[var(--yompaa-text-muted)]">
                  {strings.taskModal.completedStatusNote}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {onToggleTaskCompletion && (
                  <button
                    type="button"
                    data-testid="task-secondary-completion-btn"
                    disabled={submitting}
                    onClick={async () => {
                      setSubmitting(true);
                      try {
                        await onToggleTaskCompletion(editingTask);
                        onClose();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : String(err));
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-3.5 py-2 text-xs font-semibold text-[var(--yompaa-text)] hover:bg-[var(--yompaa-canvas)] disabled:opacity-50"
                  >
                    {editingTask.completed
                      ? strings.taskModal.reopenTaskButton
                      : strings.taskModal.markDoneButton}
                  </button>
                )}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={async () => {
                    setSubmitting(true);
                    try {
                      await onDeleteTask(editingTask.id);
                      onClose();
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--yompaa-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {strings.taskModal.deleteTaskButton}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3 py-2 text-xs font-semibold text-[var(--yompaa-danger)]"
            >
              {error}
            </p>
          )}
        </form>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--yompaa-border-subtle)] px-4 py-3 sm:px-5 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-sm font-semibold"
          >
            {strings.common.cancel}
          </button>
          <button
            type="submit"
            form="task-editor-form"
            disabled={submitting}
            className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-5 py-2 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)] disabled:opacity-50"
          >
            {mode === 'schedule'
              ? strings.taskModal.scheduleCommitButton
              : strings.taskModal.saveTaskButton}
          </button>
        </div>
      </div>
    </div>
  );
};
