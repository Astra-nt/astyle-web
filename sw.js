/* Astyle offline shell. Works at a domain root or a GitHub Pages subpath. */
const CACHE_VERSION = "astyle-shell-v1";
const SCOPE_URL = new URL("./", self.location.href).href;
const INDEX_URL = new URL("index.html", SCOPE_URL).href;
const APP_SHELL = [
  SCOPE_URL,
  INDEX_URL,
  new URL("manifest.webmanifest", SCOPE_URL).href,
  new URL("icons/favicon.ico", SCOPE_URL).href,
  new URL("icons/apple-touch-icon.png", SCOPE_URL).href,
  new URL("icons/icon-192.png", SCOPE_URL).href,
  new URL("icons/icon-512.png", SCOPE_URL).href,
  new URL("icons/icon-maskable-512.png", SCOPE_URL).href
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("astyle-shell-") && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function refreshCache(request) {
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(CACHE_VERSION);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response && response.ok) {
            const cache = await caches.open(CACHE_VERSION);
            await cache.put(INDEX_URL, response.clone());
          }
          return response;
        })
        .catch(async () => (await caches.match(INDEX_URL)) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = refreshCache(request).catch(() => null);
      if (cached) {
        event.waitUntil(network.then(() => undefined));
        return cached;
      }
      return network.then((response) => response || Response.error());
    })
  );
});
