import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Copy, Moon, X } from 'lucide-react';
import { previewDuplication } from '../domain/duplication';
import { addCalendarDays } from '../domain/time';
import type {
  Activity,
  EntityId,
  IanaZone,
  ISODate,
  TemplateConflictResolution,
} from '../domain/types';
import { format24HourClock, formatShortDayChip, type AppLocale, type AppStrings } from '../i18n/strings';

interface DuplicateModalProps {
  isOpen: boolean;
  kind: 'activityCopy' | 'dayCopy';
  workspaceId: EntityId;
  sourceDate: ISODate;
  sourceActivities: readonly Activity[];
  existingActivities: readonly Activity[];
  zone: IanaZone;
  locale: AppLocale;
  strings: AppStrings;
  onClose: () => void;
  onConfirm: (params: {
    operationId: EntityId;
    targetDate: ISODate;
    conflictPolicy: TemplateConflictResolution;
  }) => Promise<void>;
}

export const DuplicateModal: React.FC<DuplicateModalProps> = ({
  isOpen,
  kind,
  workspaceId,
  sourceDate,
  sourceActivities,
  existingActivities,
  zone,
  locale,
  strings,
  onClose,
  onConfirm,
}) => {
  const [targetDate, setTargetDate] = useState<ISODate>(() => addCalendarDays(sourceDate, 1));
  const [conflictPolicy, setConflictPolicy] = useState<TemplateConflictResolution>('skip');
  const [operationId, setOperationId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTargetDate(addCalendarDays(sourceDate, 1));
    setConflictPolicy('skip');
    setError(null);
    setSubmitting(false);
  }, [isOpen, sourceDate, kind]);

  // Mint one stable operationId per preview configuration so accidental double-clicks stay idempotent
  useEffect(() => {
    if (!isOpen) return;
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `copyop_${crypto.randomUUID()}`
        : `copyop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setOperationId(id);
  }, [isOpen, targetDate, conflictPolicy, sourceActivities]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const preview = useMemo(() => {
    if (!isOpen || sourceActivities.length === 0) return null;
    try {
      return previewDuplication({
        operationId: operationId || 'preview',
        workspaceId,
        kind,
        sourceActivities,
        targetDate,
        zone,
        existingActivities,
      });
    } catch {
      return null;
    }
  }, [isOpen, operationId, workspaceId, kind, sourceActivities, targetDate, zone, existingActivities]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!preview || preview.items.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm({
        operationId,
        targetDate,
        conflictPolicy,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-modal-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] text-[var(--yompaa-text)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--yompaa-border-subtle)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Copy className="h-4 w-4 text-[var(--yompaa-link)]" aria-hidden="true" />
            <h2 id="duplicate-modal-title" className="text-base font-bold">
              {kind === 'dayCopy' ? strings.duplicate.dayTitle : strings.duplicate.activityTitle}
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

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-4">
          <div>
            <label htmlFor="dup-target-date" className="block text-sm font-semibold mb-1.5">
              {strings.duplicate.targetDateLabel}
            </label>
            <input
              id="dup-target-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2 text-sm tabular-nums"
            />
          </div>

          {!preview || preview.items.length === 0 ? (
            <p className="text-sm text-[var(--yompaa-text-muted)]">{strings.duplicate.emptySource}</p>
          ) : (
            <>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--yompaa-text-muted)] mb-2">
                  {strings.duplicate.previewHeading} ({preview.items.length})
                </h3>
                <ul className="space-y-2">
                  {preview.items.map((item) => {
                    const hasOverlap = item.overlappingActivityIds.length > 0;
                    return (
                      <li
                        key={item.sourceActivityId}
                        className={`rounded-xl border p-3 text-sm ${
                          hasOverlap
                            ? 'border-[#FF7800] bg-[var(--yompaa-tint-orange)]'
                            : 'border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold">{item.sourceTitle}</span>
                          {item.isOvernight && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yompaa-text)]">
                              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                              {strings.duplicate.overnightTag}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs tabular-nums text-[var(--yompaa-text-muted)]">
                          {item.activity.schedule.kind === 'allDay'
                            ? `${formatShortDayChip(item.resolvedStartDate, locale, zone)} · ${strings.today.allDayLabel}`
                            : item.isOvernight
                              ? `${formatShortDayChip(item.resolvedStartDate, locale, zone)} ${format24HourClock(item.activity.schedule.start, zone)} – ${formatShortDayChip(item.resolvedEndDate, locale, zone)} ${format24HourClock(item.activity.schedule.end, zone)}`
                              : `${formatShortDayChip(item.resolvedStartDate, locale, zone)} · ${format24HourClock(item.activity.schedule.start, zone)}–${format24HourClock(item.activity.schedule.end, zone)}`}
                        </p>
                        {hasOverlap && (
                          <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-[#925B38] dark:text-[#FF7800]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {strings.duplicate.overlapTag}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {preview.hasOverlaps && (
                <fieldset className="rounded-xl border border-[var(--yompaa-border)] p-3.5 space-y-2">
                  <legend className="px-1 text-xs font-bold">
                    {strings.duplicate.conflictPolicyLabel}
                  </legend>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm">
                    <input
                      type="radio"
                      name="dup-policy"
                      checked={conflictPolicy === 'skip'}
                      onChange={() => setConflictPolicy('skip')}
                      className="h-4 w-4 accent-[#0047FF]"
                    />
                    <span>{strings.duplicate.skipOverlaps}</span>
                  </label>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm">
                    <input
                      type="radio"
                      name="dup-policy"
                      checked={conflictPolicy === 'keepOverlap'}
                      onChange={() => setConflictPolicy('keepOverlap')}
                      className="h-4 w-4 accent-[#0047FF]"
                    />
                    <span>{strings.duplicate.keepOverlaps}</span>
                  </label>
                </fieldset>
              )}

              <p className="text-xs text-[var(--yompaa-text-muted)]">
                {strings.duplicate.privateResetNote}
              </p>
            </>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3 py-2 text-xs font-semibold text-[var(--yompaa-danger)]"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--yompaa-border-subtle)] px-4 py-3 sm:px-5 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-sm font-semibold"
          >
            {strings.common.cancel}
          </button>
          <button
            type="button"
            disabled={submitting || !preview || preview.items.length === 0}
            onClick={() => void handleSubmit()}
            className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-5 py-2 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)] disabled:opacity-50"
          >
            {strings.duplicate.confirmButton}
          </button>
        </div>
      </div>
    </div>
  );
};
