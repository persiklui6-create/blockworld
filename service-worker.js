const CACHE = "blockworld-shell-8.8";
const THREE_MODULE = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=8.8",
  "./game.js?v=8.8",
  "./manifest.webmanifest",
  "./icon.svg",
  THREE_MODULE
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("blockworld-shell-") && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isGameDependency = url.href === THREE_MODULE;
  if (url.origin !== self.location.origin && !isGameDependency) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === "navigate" && url.origin === self.location.origin) {
        const shell = await cache.match("./index.html");
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
