const C = 'riak-ludo-v20-apk-blob';
const SHELL_ASSETS = [
  './',
  './index.html',
  './algerian-royal.css',
  './algerian-visuals.js',
  './game.js',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];
const AUDIO_ASSETS = [
  './assets/audio/win.m4a',
  './assets/audio/finish.m4a',
  './assets/audio/return-base.m4a',
  './assets/audio/capture.m4a',
  './assets/audio/release.m4a',
  './assets/audio/bonus/bonus-01.m4a',
  './assets/audio/bonus/bonus-02.m4a',
  './assets/audio/bonus/bonus-03.m4a'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(C).then(c => c.addAll([...SHELL_ASSETS, ...AUDIO_ASSETS]).catch(() => {}))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache large Android APK binary downloads or download pages
  if (url.pathname.endsWith('.apk') || url.pathname === '/apk' || url.pathname === '/download' || url.pathname === '/download/apk') {
    return;
  }

  if (url.pathname.includes('/assets/')) {
    if (req.headers.has('range')) {
      e.respondWith(fetch(req).catch(() => caches.match(req.url)));
      return;
    }
    e.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(C).then(c => c.put(req, clone)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }

  e.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(C).then(c => c.put(req, clone)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req))
  );
});
