/* Astyle offline shell. Works at a domain root or a GitHub Pages subpath. */
const CACHE_VERSION = "astyle-shell-v9";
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
  new URL("icons/icon-maskable-512.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1320x2868.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1260x2736.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1206x2622.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1290x2796.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1179x2556.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1170x2532.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1284x2778.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1125x2436.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1242x2688.png", SCOPE_URL).href,
  new URL("splash/apple-splash-828x1792.png", SCOPE_URL).href,
  new URL("splash/apple-splash-750x1334.png", SCOPE_URL).href,
  new URL("splash/apple-splash-2048x2732.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1668x2388.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1640x2360.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1620x2160.png", SCOPE_URL).href,
  new URL("splash/apple-splash-1488x2266.png", SCOPE_URL).href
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
