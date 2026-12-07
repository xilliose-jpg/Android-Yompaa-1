/**
 * Controlled PWA lifecycle hook:
 * - Registers Yompaa's static-shell-only /sw.js in production builds.
 * - Detects waiting service workers without unconditional skipWaiting().
 * - Protects unsaved edits before activating an update and reloading.
 * - Tracks online/offline status and install prompt capability (Chromium + iOS detection).
 */

import { useCallback, useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaLifecycleState {
  isOnline: boolean;
  swSupported: boolean;
  swRegistered: boolean;
  swControlled: boolean;
  updateAvailable: boolean;
  updateBlockedByUnsaved: boolean;
  applyUpdate: (hasUnsavedEdits: boolean) => boolean;
  dismissUpdateNotice: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  install: () => Promise<boolean>;
}

export function usePwaLifecycle(): PwaLifecycleState {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [swRegistered, setSwRegistered] = useState(false);
  const [swControlled, setSwControlled] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? Boolean(navigator.serviceWorker.controller)
      : false,
  );
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateBlockedByUnsaved, setUpdateBlockedByUnsaved] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true
    );
  });

  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const userRequestedReloadRef = useRef(false);

  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onMqChange = (e: MediaQueryListEvent) => setIsInstalled(e.matches);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    mq.addEventListener?.('change', onMqChange);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      mq.removeEventListener?.('change', onMqChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  useEffect(() => {
    // Register static-shell SW in production builds (or when built assets exist).
    // In Vite dev server, HMR / unbundled modules should not be cached by a static SW.
    if (!swSupported || !import.meta.env.PROD) return;

    let cancelled = false;

    const handleControllerChange = () => {
      setSwControlled(Boolean(navigator.serviceWorker.controller));
      if (userRequestedReloadRef.current) {
        userRequestedReloadRef.current = false;
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (cancelled) return;
        setSwRegistered(true);
        setSwControlled(Boolean(navigator.serviceWorker.controller));

        if (registration.waiting) {
          waitingWorkerRef.current = registration.waiting;
          setUpdateAvailable(true);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorkerRef.current = installing;
              setUpdateAvailable(true);
            }
          });
        });
      })
      .catch(() => {
        if (!cancelled) setSwRegistered(false);
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, [swSupported]);

  const applyUpdate = useCallback((hasUnsavedEdits: boolean): boolean => {
    if (hasUnsavedEdits) {
      setUpdateBlockedByUnsaved(true);
      return false;
    }
    setUpdateBlockedByUnsaved(false);
    const waiting = waitingWorkerRef.current;
    if (!waiting) {
      window.location.reload();
      return true;
    }
    userRequestedReloadRef.current = true;
    waiting.postMessage({ type: 'YOMPAA_APPLY_UPDATE' });
    return true;
  }, []);

  const dismissUpdateNotice = useCallback(() => {
    setUpdateAvailable(false);
    setUpdateBlockedByUnsaved(false);
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    isOnline,
    swSupported,
    swRegistered,
    swControlled,
    updateAvailable,
    updateBlockedByUnsaved,
    applyUpdate,
    dismissUpdateNotice,
    isInstallable: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIOS,
    install,
  };
}
