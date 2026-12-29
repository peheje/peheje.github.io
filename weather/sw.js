// Service Worker for Weather (/weather/) — scoped strictly to /weather/
// Uses its own cache prefix ("weather-") and cache.match() so it never
// collides with other PWAs on the same origin (e.g. /leg/).
const CACHE = "weather-v1";
const CACHE_PREFIX = "weather-";
const CACHED_NET_TIMEOUT_MS = 2500;
const UNCACHED_NET_TIMEOUT_MS = 8000;

const SHARED_ROOT_ASSETS = [
  "/favicon.svg",
  "/style.css",
  "/js/theme-init.js",
  "/js/site.js",
  "/js/scrollable-tabs.js",
  "/js/lib/suncalc.js",
  "/js/pages/weather.js",
  "/js/pages/weather-now.js",
  "/js/pages/weather-rain-mock.js",
  "/js/hamster/runtime.js",
  "/js/hamster/catalog.js",
  "/js/hamster/model.js",
  "/js/hamster/nightly.js",
  "/js/hamster/storage.js",
  "/js/hamster/view.js",
];

const OPTIONAL_ROOT_ASSETS = [
  "/hamster/nightly.json",
  "/hamster-knight.webp",
];

const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  ...SHARED_ROOT_ASSETS,
];

const ALLOWED_ROOT_PATHS = new Set([
  ...SHARED_ROOT_ASSETS,
  ...OPTIONAL_ROOT_ASSETS,
]);

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    await Promise.allSettled(OPTIONAL_ROOT_ASSETS.map((u) => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function fetchWithTimeout(req, isNav, timeoutMs) {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), timeoutMs);
  try {
    if (isNav) {
      return await fetch(req.url, { credentials: "same-origin", signal: controller.signal });
    }
    return await fetch(req, { signal: controller.signal });
  } finally {
    clearTimeout(tid);
  }
}

async function networkFirst(req, isNav, evt) {
  const cache = await caches.open(CACHE);
  const cacheKey = isNav ? "./index.html" : req;
  const cached = await cache.match(cacheKey, { ignoreSearch: isNav });

  if (cached) {
    const netP = fetch(req).then(async (res) => {
      if (res && res.status === 200) {
        await cache.put(cacheKey, res.clone()).catch(() => {});
        return res;
      }
      return null;
    });
    let tid;
    const timeoutP = new Promise((resolve) => {
      tid = setTimeout(() => resolve(null), CACHED_NET_TIMEOUT_MS);
    });
    try {
      const winner = await Promise.race([netP.catch(() => null), timeoutP]);
      clearTimeout(tid);
      if (winner) return winner;
    } catch {
      clearTimeout(tid);
    }
    evt.waitUntil(netP.catch(() => {}));
    return cached;
  }

  try {
    const res = await fetchWithTimeout(req, isNav, UNCACHED_NET_TIMEOUT_MS);
    if (res && res.status === 200) {
      await cache.put(cacheKey, res.clone()).catch(() => {});
    }
    return res;
  } catch (err) {
    if (isNav) {
      const fallback = (await cache.match("./index.html")) || (await cache.match("./"));
      if (fallback) return fallback;
    }
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Never cache cross-origin requests (Open-Meteo, Nominatim, Windy, Google Fonts)
  if (url.origin !== self.location.origin) return;

  const scopePath = new URL("./", self.registration.scope).pathname;
  const inScope = url.pathname.startsWith(scopePath);
  const isAllowedRoot = ALLOWED_ROOT_PATHS.has(url.pathname);

  // Bypass unrelated same-origin tools and assets
  if (!inScope && !isAllowedRoot) return;

  const isNav = e.request.mode === "navigate";
  e.respondWith(networkFirst(e.request, isNav, e));
});
