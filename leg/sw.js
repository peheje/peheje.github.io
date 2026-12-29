// Service Worker for Legekassen — enables offline use on iPad and phone.
// Relative paths make it work both on localhost (/) and GitHub Pages (/leg/).
// When publishing, scripts/publish-github-pages.mjs automatically stamps CACHE with the git hash
// so updated audio, images, and games roll out automatically on iPads.
const CACHE = "legekassen-dc7d3cc";
const CACHE_PREFIX = "legekassen-";
const VER = "dc7d3cc";
const NET_TIMEOUT_MS = 2000;
const vurl = (p) => (VER && /\.js$/.test(p) ? `${p}?v=${encodeURIComponent(VER)}` : p);
const CORE = [
  "./",
  "./index.html",
  "./favicon.ico",
  vurl("./shared.js"),
  vurl("./games/catalog.js"),
  vurl("./stats.js"),
  "./manifest.webmanifest",
  "./vendor/grandstander-v20-latin.woff2",
  "./vendor/grandstander-v20-latin-ext.woff2",
];

// Fetch bypassing the browser's HTTP cache (revalidates via ETag / 304) so stale max-age=600
// responses are never copied into CacheStorage on iPad Safari.
const freshAdd = async (cache, url) => {
  const res = await fetch(url, { cache: "no-cache" });
  if (res && res.status === 200) await cache.put(url, res);
};

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map((u) => freshAdd(cache, u)));
    // Pre-cache all games/*.js and menu tiles from games/catalog.js so a single online visit is enough for offline play
    try {
      const cat = await cache.match(vurl("./games/catalog.js"), { ignoreSearch: true });
      if (cat) {
        const text = await cat.text();
        const m = text.match(/^Game\.catalog\((\[[\s\S]*\])\);/m);
        if (m) {
          const list = JSON.parse(m[1]);
          const files = new Set();
          const tiles = [];
          for (const g of list) {
            for (const f of (g.files || ["games/" + g.id + ".js"])) files.add(vurl("./" + f));
            tiles.push("./images/menu/" + g.id + ".webp");
          }
          await Promise.allSettled([...files].map((u) => freshAdd(cache, u).catch(() => {})));
          await Promise.allSettled(tiles.map((u) => freshAdd(cache, u).catch(() => {})));
        }
      }
    } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first for versioned/immutable files (vendor)
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res && (res.status === 200 || res.type === "opaque")) {
    cache.put(req, res.clone()).catch(() => {});
  }
  return res;
}

// Stale-while-revalidate for audio and images: responds immediately from cache (0 ms / offline),
// and quietly updates in the background if the file changed on the server.
async function staleWhileRevalidate(req, evt) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const netP = fetch(req).then(async (res) => {
    if (res && (res.status === 200 || res.type === "opaque")) {
      await cache.put(req, res.clone()).catch(() => {});
    }
    return res;
  });
  if (cached) {
    evt.waitUntil(netP.catch(() => {}));
    return cached;
  }
  return netP;
}

// Network-first with a short timeout and cache fallback for HTML and JS:
// fresh when online, but never hangs on slow/flaky Wi-Fi.
async function networkFirst(req, isNav, evt) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: isNav });
  const netP = fetch(req, { cache: "no-cache" }).then(async (res) => {
    if (res && res.status === 200) {
      await cache.put(req, res.clone()).catch(() => {});
    }
    return res;
  });

  if (cached) {
    let tid;
    const timeoutP = new Promise((res) => { tid = setTimeout(() => res(null), NET_TIMEOUT_MS); });
    try {
      const winner = await Promise.race([netP.catch(() => null), timeoutP]);
      clearTimeout(tid);
      if (winner) return winner;
    } catch (err) {
      clearTimeout(tid);
    }
    evt.waitUntil(netP.catch(() => {}));
    return cached;
  }

  try {
    return await netP;
  } catch (err) {
    if (isNav) {
      return (await cache.match("./index.html")) || (await cache.match("./"));
    }
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // NEVER cache cross-origin requests
  if (url.origin !== self.location.origin) return;

  const base = new URL("./", self.registration.scope).pathname;
  const rel = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname.replace(/^\/+/, "");

  // Third-party libraries (versioned in filename): cache-first
  if (/^vendor\//.test(rel)) {
    e.respondWith(cacheFirst(e.request));
    return;
  }

  // Audio and images: stale-while-revalidate so updated sounds/sprites roll out without manual cache clearing
  if (/^(audio|images)\//.test(rel)) {
    e.respondWith(staleWhileRevalidate(e.request, e));
    return;
  }

  // HTML, manifest, and JS (including games/*.js): network-first with 2s timeout and offline fallback
  const isNav = e.request.mode === "navigate";
  e.respondWith(networkFirst(e.request, isNav, e));
});
