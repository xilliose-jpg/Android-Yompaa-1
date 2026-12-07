import { RefreshCw, ShieldAlert } from 'lucide-react';
import type { RuntimeCapabilityReport } from '../capabilities/inspector';
import type { AppStrings } from '../i18n/strings';

interface CapabilitiesViewProps {
  strings: AppStrings;
  report: RuntimeCapabilityReport | null;
  onRecheck: () => void;
}

export function CapabilitiesView({ strings, report, onRecheck }: CapabilitiesViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-[26px] font-bold leading-tight text-[var(--yompaa-text)] text-balance">
            {strings.capabilities.heading}
          </h1>
          <p className="text-sm text-[var(--yompaa-text-muted)]">{strings.capabilities.intro}</p>
        </div>
        <button
          type="button"
          onClick={onRecheck}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--yompaa-action)] px-4 py-2 text-sm font-semibold text-[var(--yompaa-on-action)] transition-colors hover:bg-[var(--yompaa-action-hover)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{strings.capabilities.recheckButton}</span>
        </button>
      </div>

      {report && (
        <>
          {/* Runtime Summary */}
          <section
            aria-labelledby="runtime-summary-heading"
            className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-5 space-y-4"
          >
            <h2
              id="runtime-summary-heading"
              className="text-lg font-semibold text-[var(--yompaa-text)]"
            >
              {strings.capabilities.runtimeSectionHeading}
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div className="space-y-0.5">
                <dt className="text-[var(--yompaa-text-muted)]">
                  {strings.capabilities.originLabel}
                </dt>
                <dd className="font-medium text-[var(--yompaa-text)] break-all">
                  {report.runtimeOrigin}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[var(--yompaa-text-muted)]">
                  {strings.capabilities.secureContextLabel}
                </dt>
                <dd className="font-medium text-[var(--yompaa-text)]">
                  {report.isSecureContext ? strings.common.yes : strings.common.no}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[var(--yompaa-text-muted)]">
                  {strings.capabilities.zoneLabel}
                </dt>
                <dd className="font-medium text-[var(--yompaa-text)]">{report.detectedZone}</dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[var(--yompaa-text-muted)]">
                  {strings.capabilities.notificationPermLabel}
                </dt>
                <dd className="font-medium text-[var(--yompaa-text)]">
                  {report.notificationPermissionObserved}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[var(--yompaa-text-muted)]">
                  {strings.capabilities.derivedReminderStateLabel}
                </dt>
                <dd className="font-medium text-[var(--yompaa-text)]">
                  {report.derivedReminderStateInP0}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[var(--yompaa-text-muted)]">
                  {strings.capabilities.standaloneLabel}
                </dt>
                <dd className="font-medium text-[var(--yompaa-text)]">
                  {report.displayModeStandalone ? strings.common.yes : strings.common.no}
                </dd>
              </div>
            </dl>
          </section>

          {/* Browser API Probes */}
          <section aria-labelledby="probes-heading" className="space-y-3">
            <h2 id="probes-heading" className="text-lg font-semibold text-[var(--yompaa-text)]">
              {strings.capabilities.probesHeading}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {report.probes.map((probe) => {
                const copy = strings.capabilities.probeCopy[probe.id];
                return (
                  <article
                    key={probe.id}
                    className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-[var(--yompaa-text)]">
                        {copy?.title ?? probe.apiName}
                      </h3>
                      <span className="text-sm font-semibold text-[var(--yompaa-link)] whitespace-nowrap">
                        {strings.capabilities.statusLabels[probe.observedStatus]}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[var(--yompaa-text)] break-words">
                      {probe.rawDetail}
                    </p>
                    <p className="text-sm text-[var(--yompaa-text-muted)]">
                      {copy?.limitationNote ?? probe.limitationNote}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Real-Device Matrix (NOT RUN) */}
          <section
            aria-labelledby="device-matrix-heading"
            className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-5 space-y-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  className="h-5 w-5 shrink-0 text-[var(--yompaa-brand-brown)] dark:text-[var(--yompaa-brand-orange)]"
                  aria-hidden="true"
                />
                <h2
                  id="device-matrix-heading"
                  className="text-lg font-semibold text-[var(--yompaa-text)]"
                >
                  {strings.capabilities.deviceMatrixHeading}
                </h2>
              </div>
              <p className="text-sm text-[var(--yompaa-text-muted)]">
                {strings.capabilities.deviceMatrixIntro}
              </p>
            </div>

            <div className="divide-y divide-[var(--yompaa-border-subtle)]">
              {report.realDeviceMatrix.map((item) => {
                const copy = strings.capabilities.deviceMatrixCopy[item.id];
                return (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--yompaa-text)]">
                        {copy?.scenario ?? item.scenario}
                      </p>
                      <span className="text-xs font-bold text-[var(--yompaa-danger)] whitespace-nowrap">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--yompaa-text-muted)]">
                      {copy?.targetPlatform ?? item.targetPlatform} · {copy?.reason ?? item.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Defined A/A Port Interfaces */}
          <section
            aria-labelledby="ports-heading"
            className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] p-5 space-y-3"
          >
            <h2 id="ports-heading" className="text-lg font-semibold text-[var(--yompaa-text)]">
              {strings.capabilities.portsHeading}
            </h2>
            <p className="text-sm text-[var(--yompaa-text-muted)]">
              {strings.capabilities.portsIntro}
            </p>
            <ul className="space-y-2.5 text-sm">
              {strings.capabilities.portsItems.map((item) => (
                <li key={item.label} className="space-y-0.5">
                  <p className="font-semibold text-[var(--yompaa-text)]">{item.label}</p>
                  <p className="text-[var(--yompaa-text-muted)]">{item.value}</p>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
