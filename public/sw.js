self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Gestionnaire fetch obligatoire pour que Chrome Android autorise l'installation
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
