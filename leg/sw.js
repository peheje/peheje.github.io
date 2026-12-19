// Service Worker for Legekassen — enables offline use on iPad and phone.
// Relative paths make it work both on localhost (/) and GitHub Pages (/leg/).
// When publishing, scripts/publish-github-pages.mjs automatically stamps CACHE with the git hash
// so updated audio, images, and games roll out automatically on iPads.
const CACHE = "legekassen-688491d";
const NET_TIMEOUT_MS = 2000;
const CORE = [
  "./",
  "./index.html",
  "./favicon.ico",
  "./shared.js",
  "./games/catalog.js",
  "./stats.js",
  "./manifest.webmanifest",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    // Pre-cache all games/*.js and menu tiles from games/catalog.js so a single online visit is enough for offline play
    try {
      const cat = await cache.match("./games/catalog.js");
      if (cat) {
        const text = await cat.text();
        const m = text.match(/^Game\.catalog\((\[[\s\S]*\])\);/m);
        if (m) {
          const list = JSON.parse(m[1]);
          const files = new Set();
          const tiles = [];
          for (const g of list) {
            for (const f of (g.files || ["games/" + g.id + ".js"])) files.add("./" + f);
            tiles.push("./images/menu/" + g.id + ".webp");
          }
          await Promise.allSettled([...files].map((u) => cache.add(u).catch(() => {})));
          await Promise.allSettled(tiles.map((u) => cache.add(u).catch(() => {})));
        }
      }
    } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first for versioned/immutable files (vendor, Google Fonts)
async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res && (res.status === 200 || res.type === "opaque")) {
    const cache = await caches.open(CACHE);
    cache.put(req, res.clone()).catch(() => {});
  }
  return res;
}

// Stale-while-revalidate for audio and images: responds immediately from cache (0 ms / offline),
// and quietly updates in the background if the file changed on the server.
async function staleWhileRevalidate(req, evt) {
  const cached = await caches.match(req);
  const netP = fetch(req).then(async (res) => {
    if (res && (res.status === 200 || res.type === "opaque")) {
      const cache = await caches.open(CACHE);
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
  const cached = await caches.match(req, { ignoreSearch: isNav });
  const netP = fetch(req).then(async (res) => {
    if (res && res.status === 200) {
      const cache = await caches.open(CACHE);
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
      return (await caches.match("./index.html")) || (await caches.match("./"));
    }
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Cache Google Fonts gently so they work offline without failing
  if (url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com") {
    e.respondWith(cacheFirst(e.request).catch(() => new Response("", { status: 504 })));
    return;
  }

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
