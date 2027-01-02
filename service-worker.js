/* Railway Study Library — Offline Service Worker (GitHub Pages compatible)
 * Strictly caches ONLY the app shell + files explicitly fetched/cached by the student.
 */
const SHELL_CACHE = 'rsl-shell-v88';
const FILES_CACHE = 'rsl-files-v88';

const SHELL_ASSETS = [
  './',
  './index.html',
  './mock-exam-at.html',
  './manifest.json',
  './apple-touch-icon.png',
  './favicon-32.png',
  './favicon.svg',
  './assets/css/fonts.css',
  './assets/css/styles.css',
  './assets/css/features.css',
  './assets/css/video-theme.css',
  './assets/css/academy.css',
  './assets/js/utils.js',
  './assets/js/data.js',
  './assets/js/glossary-data.js',
  './assets/js/summaries-data.js',
  './assets/js/flashcards-data.js',
  './assets/js/app.js',
  './assets/js/features.js',
  './assets/js/assistant.js',
  './assets/js/calculator.js',
  './assets/js/video-fx.js',
  './assets/js/academy-data.js',
  './assets/js/academy.js',
  './assets/academy-diagrams/at_fishplate.jpg',
  './assets/academy-diagrams/at_spikes_types.jpg',
  './assets/academy-diagrams/mod_dc_circuit_quiz.jpg',
  './assets/essay-diagrams/am_a5_p4.jpg',
  './assets/essay-diagrams/am_a5_p3.jpg',
  './assets/essay-diagrams/am_a5_p2.jpg',
  './assets/essay-diagrams/am_a5_p1.jpg',
  './assets/essay-diagrams/am_a4_p2.jpg',
  './assets/essay-diagrams/am_a4_p1.jpg',
  './assets/essay-diagrams/am_a3_p5.jpg',
  './assets/essay-diagrams/am_a3_p4.jpg',
  './assets/essay-diagrams/am_a3_p2.jpg',
  './assets/academy-diagrams/at_fang_hook.jpg',
  './assets/academy-diagrams/at_fastening_forces.jpg',
  './assets/academy-diagrams/at_fastening_parts.jpg',
  './assets/academy-diagrams/mod_ac_loco.jpg',
  './assets/academy-diagrams/tt_wheel_track.jpg',
  './assets/js/firebase-sync.js',
  './assets/icon-192.svg',
  './assets/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const results = await Promise.allSettled(
        SHELL_ASSETS.map((asset) => cache.add(asset))
      );
      const failed = results
        .map((r, i) => (r.status === 'rejected' ? SHELL_ASSETS[i] : null))
        .filter(Boolean);
      if (failed.length) {
        console.warn('[SW] Some shell assets failed to cache:', failed);
      }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== FILES_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // For HTML navigation: network first, fall back to cached index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // For app assets & explicitly downloaded files: cache first, then network
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && url.pathname.includes('/assets/previews/')) {
          const copy = res.clone();
          caches.open(FILES_CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

// Explicit message API so the UI accurately caches or deletes files on user request
self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (msg.type === 'CACHE_FILE' && msg.url) {
    event.waitUntil(
      caches.open(FILES_CACHE).then(async (cache) => {
        try {
          const res = await fetch(msg.url);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          await cache.put(msg.url, res);
          event.source?.postMessage({ type: 'CACHE_RESULT', ok: true, url: msg.url });
        } catch (err) {
          event.source?.postMessage({ type: 'CACHE_RESULT', ok: false, url: msg.url, error: String(err) });
        }
      })
    );
  } else if (msg.type === 'UNCACHE_FILE' && msg.url) {
    event.waitUntil(
      caches.open(FILES_CACHE).then(async (cache) => {
        await cache.delete(msg.url);
        event.source?.postMessage({ type: 'UNCACHE_RESULT', ok: true, url: msg.url });
      })
    );
  }
});