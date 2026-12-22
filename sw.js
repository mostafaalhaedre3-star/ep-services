/* EP Services service worker: cache the public shell only. Never cache admin or Supabase data. */
"use strict";
const CACHE = "ep-services-shell-v38";
const SHELL = [
  "./", "./index.html", "./offline.html", "./manifest.webmanifest",
  "./assets/favicon.svg", "./assets/app-icon.svg", "./assets/logo.jpg.jpg",
  "./assets/design-votes/pulse-core.svg", "./assets/design-votes/bright-grid.svg", "./assets/design-votes/midnight-signal.svg", "./assets/design-votes/editorial-tech.svg",
  "./css/style.css?v=20261221-32", "./css/home.css?v=20261222-06", "./css/inner.css?v=20261222-05",
  "./js/admin-config.js?v=20261221-15", "./js/config.js?v=20261221-25", "./js/content.js?v=20261221-25",
  "./js/app.js?v=20261222-06", "./js/pwa.js?v=20261221-25"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("ep-services-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || /admin\.html$/i.test(url.pathname)) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put("./index.html", copy)); }
      return response;
    }).catch(async () => (await caches.match("./index.html")) || (await caches.match("./offline.html"))));
    return;
  }
  if (!/\.(?:css|js|svg|png|jpg|jpeg|webp|woff2?)$/i.test(url.pathname) && !url.pathname.endsWith(".webmanifest")) return;
  event.respondWith(caches.match(request).then(cached => {
    const fresh = fetch(request).then(response => {
      if (response.ok) {
        /* Clone before returning the response so Cache Storage never reads a consumed body. */
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
      }
      return response;
    }).catch(() => cached);
    return cached || fresh;
  }));
});
