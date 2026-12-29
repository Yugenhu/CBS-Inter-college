/* ==========================================================================
   CBS Inter College V4 — Service Worker (Public Shell Only)
   - Bumped to v4 to evict stale V3 caches immediately.
   - Network-first for HTML & ALL /assets/js/ so hotfixes propagate immediately.
   - Strictly NEVER caches protected admin/teacher/auth/tracking/supabase data.
   ========================================================================== */

const CACHE_NAME = 'cbs-public-shell-v4';
const OFFLINE_URL = '/offline';

const PRECACHE_ASSETS = [
  '/',
  '/offline',
  '/assets/cbs-crest.png',
  '/assets/favicon.svg',
  '/assets/css/tokens.css',
  '/assets/css/base.css',
  '/assets/css/layout.css',
  '/assets/css/public.css',
  '/manifest.webmanifest'
];

const NEVER_CACHE_PREFIXES = [
  '/admin',
  '/teacher',
  '/student',
  '/parent',
  '/principal/dashboard',
  '/staff-access',
  '/staff-login',
  '/teacher-registration',
  '/forgot-password',
  '/admissions/track',
  '/tc-verification',
  '/complaints',
  '/disclosure',
  '/api'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (NEVER_CACHE_PREFIXES.some((p) => url.pathname.startsWith(p))) {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Network-first for HTML and ALL JS modules so fixes deploy immediately
  if (req.headers.get('accept')?.includes('text/html') || url.pathname.startsWith('/assets/js/')) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && req.headers.get('accept')?.includes('text/html')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req).then((c) => c || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // Static images/CSS/fonts: cache-first with background refresh
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
