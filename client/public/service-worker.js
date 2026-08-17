// Minimal PWA service worker. Only caches the static app shell so the UI can
// boot offline; it deliberately never intercepts /api/* requests, so no
// healthcare data is cached indiscriminately by the service worker layer.
// Offline data persistence for ASHA workflows is handled separately via
// IndexedDB/Dexie (see src/offline/db.ts), which the user controls and can clear.

const CACHE_NAME = "jeevansetu-shell-v1";
const SHELL_ASSETS = ["/", "/index.html", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/socket.io")) {
    return; // never cache API/socket traffic
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
