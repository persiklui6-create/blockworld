const CACHE = "dayndraft-shell-14.2";
const THREE_MODULE = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const LOCAL_ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=14.2",
  "./game.js?v=14.2",
  "./manifest.webmanifest",
  "./icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // The local game shell must be cached for offline launch.
    await cache.addAll(LOCAL_ASSETS);
    // Three.js is required by the game. Try to save it now, but do not
    // cancel the service-worker installation if the CDN is temporarily unavailable.
    try {
      const response = await fetch(THREE_MODULE, { mode: "cors", cache: "no-cache" });
      if (response.ok) await cache.put(THREE_MODULE, response);
    } catch (error) {
      // It can still be cached on the next online game launch.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith("dayndraft-shell-") || key.startsWith("blockworld-shell-")) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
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
      if (response && response.ok) await cache.put(request, response.clone());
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
