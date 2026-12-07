import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Database,
  FlaskConical,
  FolderPlus,
  HardDrive,
  Laptop,
  Moon,
  Sun,
} from 'lucide-react';
import type { RuntimeCapabilityReport } from '../capabilities/inspector';
import type { IanaZone, Workspace } from '../domain/types';
import type { AppLocale, AppStrings, ThemePreference } from '../i18n/strings';
import type { PwaLifecycleState } from '../pwa/usePwaLifecycle';
import type { StoragePersistenceStatus } from '../storage/indexedDbRepository';
import { BackupSection } from './BackupSection';
import { CapabilitiesView } from './CapabilitiesView';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsScopeViewProps {
  theme: ThemePreference;
  locale: AppLocale;
  zone: IanaZone;
  strings: AppStrings;
  workspaces: readonly Workspace[];
  activeWorkspaceId: string;
  isDemoMode: boolean;
  storageStatus: StoragePersistenceStatus;
  capabilityReport: RuntimeCapabilityReport | null;
  pwa: PwaLifecycleState;
  onChangeTheme: (theme: ThemePreference) => void;
  onChangeLocale: (locale: AppLocale) => void;
  onSelectWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: (label: string) => Promise<void>;
  onToggleDemoMode: (enabled: boolean) => void;
  onRequestPersistentStorage: () => Promise<void>;
  onExportBackup: () => Promise<{ filename: string; json: string }>;
  onRestoreBackup: (rawJson: string, byteLength: number, newWorkspaceLabel: string) => Promise<void>;
  onRecheckCapabilities: () => void;
  onTriggerForegroundCue: () => void;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsScopeView: React.FC<SettingsScopeViewProps> = ({
  theme,
  locale,
  zone,
  strings,
  workspaces,
  activeWorkspaceId,
  isDemoMode,
  storageStatus,
  capabilityReport,
  pwa,
  onChangeTheme,
  onChangeLocale,
  onSelectWorkspace,
  onCreateWorkspace,
  onToggleDemoMode,
  onRequestPersistentStorage,
  onExportBackup,
  onRestoreBackup,
  onRecheckCapabilities,
  onTriggerForegroundCue,
}) => {
  const [newWsName, setNewWsName] = useState('');
  const [creatingWs, setCreatingWs] = useState(false);
  const [requestingPersist, setRequestingPersist] = useState(false);
  const [devExpanded, setDevExpanded] = useState(false);

  const activeWorkspaceLabel =
    workspaces.find((w) => w.id === activeWorkspaceId)?.label ??
    strings.common.defaultWorkspaceLabel;

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWsName.trim();
    if (!trimmed) return;
    setCreatingWs(true);
    try {
      await onCreateWorkspace(trimmed);
      setNewWsName('');
    } finally {
      setCreatingWs(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold tracking-tight">{strings.settings.heading}</h1>

      {/* Appearance & Language */}
      <section className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 sm:p-5 space-y-5">
        <div>
          <h2 className="text-sm font-bold mb-2.5">{strings.settings.themeHeading}</h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'system', label: strings.settings.themeOptions.system, Icon: Laptop },
                { id: 'light', label: strings.settings.themeOptions.light, Icon: Sun },
                { id: 'dark', label: strings.settings.themeOptions.dark, Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => {
              const selected = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeTheme(id)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold ${
                    selected
                      ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                      : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[var(--yompaa-border-subtle)] pt-4">
          <h2 className="text-sm font-bold mb-2.5">{strings.settings.languageHeading}</h2>
          <div className="grid grid-cols-2 gap-2 max-w-xs">
            {(
              [
                { id: 'th', label: 'ภาษาไทย' },
                { id: 'en', label: 'English' },
              ] as const
            ).map(({ id, label }) => {
              const selected = locale === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeLocale(id)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold ${
                    selected
                      ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                      : 'border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workspaces & Separate Demo Sandbox */}
      <section className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold">{strings.settings.workspaceHeading}</h2>
          <p className="mt-1 text-xs text-[var(--yompaa-text-muted)]">
            {strings.settings.workspaceDescription}
          </p>
        </div>

        <ul className="space-y-2">
          {workspaces.map((ws) => {
            const isActive = !isDemoMode && ws.id === activeWorkspaceId;
            return (
              <li key={ws.id}>
                <button
                  type="button"
                  onClick={() => onSelectWorkspace(ws.id)}
                  className={`flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left ${
                    isActive
                      ? 'border-[var(--yompaa-action)] bg-[var(--yompaa-tint-blue)] dark:bg-[var(--yompaa-surface-muted)]'
                      : 'border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] hover:bg-[var(--yompaa-surface-muted)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <HardDrive className="h-4 w-4 shrink-0 text-[var(--yompaa-text-muted)]" aria-hidden="true" />
                    <span className="truncate text-sm font-bold">{ws.label}</span>
                  </span>
                  {isActive && (
                    <span className="text-xs font-bold text-[var(--yompaa-link)]">
                      {strings.settings.activeTag}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <form onSubmit={(e) => void handleCreateWorkspace(e)} className="flex flex-wrap gap-2">
          <input
            type="text"
            maxLength={60}
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            placeholder={strings.settings.newWorkspacePlaceholder}
            aria-label={strings.settings.newWorkspacePlaceholder}
            className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-canvas)] px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={creatingWs || !newWsName.trim()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-4 py-2 text-sm font-semibold hover:bg-[var(--yompaa-canvas)] disabled:opacity-50"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            <span>{strings.settings.createWorkspaceButton}</span>
          </button>
        </form>

        <div className="border-t border-[var(--yompaa-border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => onToggleDemoMode(!isDemoMode)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-4 py-2 text-xs font-semibold hover:bg-[var(--yompaa-canvas)]"
          >
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            <span>
              {isDemoMode ? strings.settings.exitDemoButton : strings.settings.openDemoButton}
            </span>
          </button>
        </div>
      </section>

      {/* Backup & Restore */}
      <BackupSection
        isDemoMode={isDemoMode}
        activeWorkspaceLabel={activeWorkspaceLabel}
        zone={zone}
        locale={locale}
        strings={strings}
        onExportBackup={onExportBackup}
        onRestoreBackup={onRestoreBackup}
      />

      {/* Local Browser Storage & Persistent Storage Request */}
      <section className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--yompaa-link)]" aria-hidden="true" />
          <h2 className="text-base font-bold">{strings.settings.storageHeading}</h2>
        </div>

        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
          <div className="rounded-xl bg-[var(--yompaa-surface-muted)] p-3">
            <dt className="text-[var(--yompaa-text-muted)]">{strings.settings.storageStatusLabel}</dt>
            <dd className="mt-1 font-bold">
              {storageStatus.persisted === true
                ? strings.settings.storagePersistedYes
                : storageStatus.persisted === false
                  ? strings.settings.storagePersistedNo
                  : strings.settings.storagePersistedUnknown}
            </dd>
          </div>
          <div className="rounded-xl bg-[var(--yompaa-surface-muted)] p-3">
            <dt className="text-[var(--yompaa-text-muted)]">{strings.settings.storageUsageLabel}</dt>
            <dd className="mt-1 font-bold tabular-nums">
              {formatBytes(storageStatus.usageBytes)} / {formatBytes(storageStatus.quotaBytes)}
            </dd>
          </div>
        </dl>

        {storageStatus.supported && storageStatus.persisted !== true && (
          <button
            type="button"
            disabled={requestingPersist}
            onClick={async () => {
              setRequestingPersist(true);
              try {
                await onRequestPersistentStorage();
              } finally {
                setRequestingPersist(false);
              }
            }}
            className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2 text-xs font-bold hover:bg-[var(--yompaa-surface-muted)] disabled:opacity-50"
          >
            {strings.settings.requestPersistButton}
          </button>
        )}

        <p className="text-xs text-[var(--yompaa-text-muted)]">
          {strings.settings.storageNotBackupWarning}
        </p>
      </section>

      {/* PWA Install Section */}
      <section className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold">{strings.pwa.installHeading}</h2>
        <PWAInstallButton pwa={pwa} strings={strings} />
      </section>

      {/* Collapsible Developer Diagnostics, Foreground Cue Demo, and P0/P1 Architecture Scope */}
      <section className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] overflow-hidden">
        <button
          type="button"
          aria-expanded={devExpanded}
          onClick={() => setDevExpanded((v) => !v)}
          className="flex w-full min-h-[56px] items-center justify-between gap-3 px-4 py-3.5 sm:px-5 text-left hover:bg-[var(--yompaa-surface-muted)]"
        >
          <div>
            <h2 className="text-sm font-bold">{strings.settings.developerDisclosureTitle}</h2>
            <p className="text-xs text-[var(--yompaa-text-muted)]">
              {strings.settings.developerDisclosureSubtitle}
            </p>
          </div>
          {devExpanded ? (
            <ChevronUp className="h-5 w-5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />
          )}
        </button>

        {devExpanded && (
          <div className="border-t border-[var(--yompaa-border-subtle)] px-4 py-5 sm:px-5 space-y-6">
            {/* Foreground-only cue demo (kept strictly secondary & explicitly labeled) */}
            <div className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--yompaa-link)]" aria-hidden="true" />
                <h3 className="text-sm font-bold">{strings.foregroundCue.heading}</h3>
              </div>
              <p className="text-xs text-[var(--yompaa-text-muted)]">
                {strings.foregroundCue.body}
              </p>
              <button
                type="button"
                onClick={onTriggerForegroundCue}
                className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--yompaa-canvas)]"
              >
                {strings.foregroundCue.triggerButton}
              </button>
            </div>

            {/* Settled Architecture Decisions */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold">{strings.settings.decisionsHeading}</h3>
              <p className="text-xs text-[var(--yompaa-text-muted)]">
                {strings.settings.decisionsIntro}
              </p>
              <div className="space-y-2">
                {strings.settings.decisionRows.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-surface-muted)] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{row.id}</span>
                      <span>{row.status}</span>
                    </div>
                    <p className="mt-1 text-[var(--yompaa-text-muted)]">{row.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Roadmap Scope & Open Launch Gates */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold">{strings.settings.deferredHeading}</h3>
              <ul className="space-y-1.5 text-xs">
                {strings.settings.deferredRows.map((row) => (
                  <li
                    key={row.area}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg border border-[var(--yompaa-border-subtle)] px-3 py-2"
                  >
                    <span className="font-semibold">
                      [{row.phase}] {row.area}
                    </span>
                    <span className="text-[var(--yompaa-text-muted)]">{row.status}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold">{strings.settings.gatesHeading}</h3>
              <ul className="space-y-1.5 text-xs">
                {strings.settings.gatesRows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg border border-[var(--yompaa-border-subtle)] px-3 py-2"
                  >
                    <span className="font-bold">
                      {row.id} ({row.status})
                    </span>
                    <span className="text-[var(--yompaa-text-muted)]">{row.scope}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Runtime Capability Inspection */}
            <div className="border-t border-[var(--yompaa-border-subtle)] pt-5">
              <CapabilitiesView
                report={capabilityReport}
                strings={strings}
                onRecheck={onRecheckCapabilities}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
