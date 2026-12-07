/**
 * Yompaa P1 Static-Shell Service Worker.
 * Authority: ARCHITECTURE.md §10, PRD.md YP-22, TEST_PLAN.md TC-056.
 *
 * Strict guarantees:
 * - Caches ONLY the explicit list of app-owned static shell assets (STATIC_ASSETS).
 * - NEVER caches /api/* requests, non-GET requests, imported files, or arbitrary runtime URLs.
 * - NEVER calls skipWaiting() unconditionally on install; waits for client-verified
 *   YOMPAA_APPLY_UPDATE after unsaved edits and schema compatibility checks pass.
 * - Cleans ONLY obsolete Yompaa-owned `yompaa-shell-*` caches on activate; never touches
 *   other applications' caches or IndexedDB.
 */

const CACHE_PREFIX = 'yompaa-shell-';
const CACHE_NAME = '__YOMPAA_SHELL_CACHE_NAME__';
const STATIC_ASSETS = /*__YOMPAA_STATIC_ASSETS__*/ [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

const ALLOWLIST_PATHS = new Set(STATIC_ASSETS);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)),
  );
  // Deliberately do NOT call self.skipWaiting() here so unsaved edits are protected.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((obsoleteKey) => caches.delete(obsoleteKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'YOMPAA_APPLY_UPDATE') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache API paths or arbitrary dynamic data paths.
  if (url.pathname.startsWith('/api/')) return;

  // Navigation requests fall back to the cached app shell '/index.html' when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.open(CACHE_NAME).then((cache) => cache.match('/index.html')),
      ),
    );
    return;
  }

  // Strictly serve only explicitly precached static shell assets; never write arbitrary responses to cache.
  if (ALLOWLIST_PATHS.has(url.pathname)) {
    event.respondWith(
      caches
        .open(CACHE_NAME)
        .then((cache) =>
          cache.match(url.pathname).then((cached) => cached || fetch(request)),
        ),
    );
  }
});
