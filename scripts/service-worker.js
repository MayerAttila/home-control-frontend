// Only build-time static assets are eligible. No API responses, streams or authenticated pages.
const prefix = "hc-static-";
const build = __BUILD__;
const cacheName = prefix + build;
const paths = __ASSETS__;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          paths.map(
            (path) =>
              new Request(path, { credentials: "omit", cache: "reload" }),
          ),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("message", (e) => {
  if (e.data === "activate") void self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (
    req.method !== "GET" ||
    u.origin !== self.location.origin ||
    u.search ||
    req.headers.has("range")
  )
    return;
  if (req.mode === "navigate" && u.pathname === "/") {
    event.respondWith(
      fetch(req).catch(async () =>
        (await caches.open(cacheName)).match("/offline.html"),
      ),
    );
  } else if (paths.includes(u.pathname)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then(async (cache) => (await cache.match(u.pathname)) || fetch(req)),
    );
  }
});
