/*
 * TITAN CLUB GYM — Stage 1 prototype service worker.
 *
 * Deliberately minimal and pass-through: it registers so the prototype can be
 * installed as a PWA when served over HTTPS/localhost, but it does NOT cache
 * anything and does NOT touch requests. No offline claims are made.
 */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass-through: let the browser handle every request normally.
});
