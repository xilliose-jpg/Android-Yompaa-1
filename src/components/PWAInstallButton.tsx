import React, { useState } from 'react';
import { CheckCircle2, Download, Share, X } from 'lucide-react';
import type { PwaLifecycleState } from '../pwa/usePwaLifecycle';
import type { AppStrings } from '../i18n/strings';

interface PWAInstallButtonProps {
  pwa: PwaLifecycleState;
  strings: AppStrings;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ pwa, strings }) => {
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (pwa.isInstalled) {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-3.5 py-2.5 text-xs font-semibold">
        <CheckCircle2 className="h-4 w-4 text-[#0047FF] dark:text-[#BBF500]" aria-hidden="true" />
        <span>{strings.pwa.installedBadge}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {pwa.isInstallable ? (
        <button
          type="button"
          onClick={() => void pwa.install()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--yompaa-action)] px-4 py-2.5 text-sm font-bold text-[var(--yompaa-on-action)] hover:bg-[var(--yompaa-action-hover)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{strings.pwa.installButton}</span>
        </button>
      ) : pwa.isIOS ? (
        <button
          type="button"
          onClick={() => setShowIosGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--yompaa-surface-muted)]"
        >
          <Share className="h-4 w-4" aria-hidden="true" />
          <span>{strings.pwa.iosInstallButton}</span>
        </button>
      ) : (
        <p className="text-xs text-[var(--yompaa-text-muted)]">{strings.pwa.desktopHint}</p>
      )}

      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 id="ios-install-title" className="text-base font-bold">
                {strings.pwa.iosModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                aria-label={strings.common.close}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-[var(--yompaa-surface-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ol className="space-y-2 text-sm text-[var(--yompaa-text)]">
              <li>{strings.pwa.iosStep1}</li>
              <li>{strings.pwa.iosStep2}</li>
              <li>{strings.pwa.iosStep3}</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-4 py-2 text-sm font-bold text-[var(--yompaa-on-action)]"
            >
              {strings.common.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
