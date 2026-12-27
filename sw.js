const CACHE_NAME = 'apex-velocity-v3-broadcast';
const ASSETS = [
  './',
  './index.html',
  './game.js',
  './three_with_gltf.min.js',
  './manifest.webmanifest',
  './audio/comm_start.mp3',
  './audio/comm_overtake.mp3',
  './audio/comm_nitro.mp3',
  './audio/comm_lead.mp3',
  './audio/comm_radio.mp3',
  './audio/comm_close.mp3'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
