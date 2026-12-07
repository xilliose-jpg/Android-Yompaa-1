import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, ShieldAlert, Upload } from 'lucide-react';
import {
  validateAndPreviewPersonalBackup,
  type BackupDryRunSummary,
} from '../domain/backup';
import type { IanaZone } from '../domain/types';
import { formatDisplayDate, type AppLocale, type AppStrings } from '../i18n/strings';

interface BackupSectionProps {
  isDemoMode: boolean;
  activeWorkspaceLabel: string;
  zone: IanaZone;
  locale: AppLocale;
  strings: AppStrings;
  onExportBackup: () => Promise<{ filename: string; json: string }>;
  onRestoreBackup: (rawJson: string, byteLength: number, newWorkspaceLabel: string) => Promise<void>;
}

export const BackupSection: React.FC<BackupSectionProps> = ({
  isDemoMode,
  activeWorkspaceLabel,
  zone,
  locale,
  strings,
  onExportBackup,
  onRestoreBackup,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pendingJson, setPendingJson] = useState<string | null>(null);
  const [pendingBytes, setPendingBytes] = useState<number>(0);
  const [dryRun, setDryRun] = useState<BackupDryRunSummary | null>(null);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (isDemoMode) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      const { filename, json } = await onExportBackup();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage(strings.backup.exportSuccess);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setDryRun(null);
    setPendingJson(null);

    try {
      const rawText = await file.text();
      const summary = validateAndPreviewPersonalBackup(rawText, file.size);
      setPendingJson(rawText);
      setPendingBytes(file.size);
      setDryRun(summary);
      const dateStamp = summary.exportedAt.slice(0, 10);
      setNewWorkspaceName(`${strings.common.restoredWorkspacePrefix} (${dateStamp})`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingJson || !dryRun) return;
    const label = newWorkspaceName.trim() || strings.common.restoredWorkspacePrefix;
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      await onRestoreBackup(pendingJson, pendingBytes, label);
      setDryRun(null);
      setPendingJson(null);
      setPendingBytes(0);
      setStatusMessage(strings.backup.restoreSuccess(label));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 sm:p-5 space-y-4">
      <div>
        <h2 className="text-base font-bold">{strings.backup.heading}</h2>
        <p className="mt-1 text-sm text-[var(--yompaa-text-muted)]">{strings.backup.description}</p>
      </div>

      {/* Private notes warning */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3 text-xs text-[var(--yompaa-text-muted)]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yompaa-text)]" aria-hidden="true" />
        <span>{strings.backup.privateNotesWarning}</span>
      </div>

      {/* Export control */}
      <div className="space-y-2">
        {isDemoMode ? (
          <p className="rounded-xl border border-[#FF7800] bg-[var(--yompaa-tint-orange)] px-3.5 py-2.5 text-xs font-semibold">
            {strings.backup.exportDemoDisabled}
          </p>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--yompaa-action)] px-4 py-2.5 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)] disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {strings.backup.exportButton} ({activeWorkspaceLabel})
            </span>
          </button>
        )}
      </div>

      {/* Import / Dry-run Restore */}
      <div className="border-t border-[var(--yompaa-border-subtle)] pt-4 space-y-3">
        <h3 className="text-sm font-bold">{strings.backup.importHeading}</h3>
        <p className="text-xs text-[var(--yompaa-text-muted)]">{strings.backup.importHint}</p>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void handleFileSelect(e)}
          className="sr-only"
          aria-label={strings.backup.importChooseFile}
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--yompaa-surface-muted)]"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{strings.backup.importChooseFile}</span>
        </button>

        {/* Dry-run preview panel */}
        {dryRun && (
          <div className="rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] p-4 space-y-3">
            <div className="flex items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0047FF] dark:text-[#BBF500]"
                aria-hidden="true"
              />
              <p className="text-sm font-bold">{strings.backup.dryRunTitle}</p>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-[var(--yompaa-text-muted)]">{strings.backup.dryRunExportedAt}</dt>
                <dd className="font-semibold tabular-nums">
                  {formatDisplayDate(dryRun.exportedAt.slice(0, 10), locale, zone)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--yompaa-text-muted)]">{strings.backup.dryRunZone}</dt>
                <dd className="font-semibold">{dryRun.sourceZone}</dd>
              </div>
              <div>
                <dt className="text-[var(--yompaa-text-muted)]">{strings.backup.dryRunCategories}</dt>
                <dd className="font-semibold tabular-nums">{dryRun.counts.categories}</dd>
              </div>
              <div>
                <dt className="text-[var(--yompaa-text-muted)]">{strings.backup.dryRunActivities}</dt>
                <dd className="font-semibold tabular-nums">
                  {dryRun.counts.activities} ({dryRun.counts.completedActivities}{' '}
                  {strings.today.completedLabel})
                </dd>
              </div>
              <div>
                <dt className="text-[var(--yompaa-text-muted)]">{strings.backup.dryRunTasks}</dt>
                <dd className="font-semibold tabular-nums">{dryRun.counts.tasks}</dd>
              </div>
              <div>
                <dt className="text-[var(--yompaa-text-muted)]">{strings.backup.dryRunRoutines}</dt>
                <dd className="font-semibold tabular-nums">
                  {dryRun.counts.series} / {dryRun.counts.templateVersions}
                </dd>
              </div>
            </dl>

            {dryRun.containsPrivateNotes && (
              <p className="text-xs font-semibold text-[var(--yompaa-text)]">
                {strings.backup.dryRunNotesPresent}
              </p>
            )}
            <p className="text-xs text-[var(--yompaa-text-muted)]">
              {strings.backup.dryRunRemindersResetNote}
            </p>

            <div>
              <label htmlFor="restore-ws-name" className="block text-xs font-semibold mb-1">
                {strings.backup.newWorkspaceNameLabel}
              </label>
              <input
                id="restore-ws-name"
                type="text"
                maxLength={80}
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmRestore()}
                className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-4 py-2 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)] disabled:opacity-50"
              >
                {strings.backup.confirmRestoreButton}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDryRun(null);
                  setPendingJson(null);
                }}
                className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-sm font-semibold"
              >
                {strings.backup.cancelRestoreButton}
              </button>
            </div>
          </div>
        )}
      </div>

      {statusMessage && (
        <p
          role="status"
          className="rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-tint-lime)] px-3.5 py-2.5 text-xs font-semibold text-[var(--yompaa-text)]"
        >
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--yompaa-danger)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}
    </section>
  );
};
