// Service Worker til Legekassen — gør appen brugbar offline på iPad og telefon.
// Relative stier gør, at den virker både på localhost (/) og GitHub Pages (/leg/).
// Ved publicering erstatter scripts/publiser-github-pages.mjs automatisk CACHE med git-hashet,
// så opdaterede lyde, billeder og spil slår igennem af sig selv på iPads.
const CACHE = "legekassen-365f97b";
const NET_TIMEOUT_MS = 2000;
const KERNE = [
  "./",
  "./index.html",
  "./favicon.ico",
  "./shared.js",
  "./spil/katalog.js",
  "./statistik.js",
  "./fjernbetjening.js",
  "./manifest.webmanifest",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(KERNE);
    // Præ-cachér alle spil/*.js og menu-fliser fra spil/katalog.js, så første online-besøg er nok til offline-brug
    try {
      const kat = await cache.match("./spil/katalog.js");
      if (kat) {
        const tekst = await kat.text();
        const m = tekst.match(/^Spil\.katalog\((\[[\s\S]*\])\);/m);
        if (m) {
          const liste = JSON.parse(m[1]);
          const filer = new Set();
          const fliser = [];
          for (const g of liste) {
            for (const f of (g.filer || ["spil/" + g.id + ".js"])) filer.add("./" + f);
            fliser.push("./billeder/menu/" + g.id + ".webp");
          }
          await Promise.allSettled([...filer].map((u) => cache.add(u).catch(() => {})));
          await Promise.allSettled(fliser.map((u) => cache.add(u).catch(() => {})));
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

// Cache-first til versionsstyrede/uændrede filer (vendor, Google Fonts)
async function cacheFoerst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res && (res.status === 200 || res.type === "opaque")) {
    const cache = await caches.open(CACHE);
    cache.put(req, res.clone()).catch(() => {});
  }
  return res;
}

// Stale-while-revalidate til lyd og billeder: svarer straks fra cache (0 ms / offline),
// og opdaterer stille i baggrunden hvis filen er ændret på serveren.
async function cacheMedOpdatering(req, evt) {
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

// Network-first med kort timeout og cache-fallback til HTML og JS:
// frisk online, men hænger aldrig på langsomt/ustabilt wi-fi.
async function netFoerst(req, erNav, evt) {
  const cached = await caches.match(req, { ignoreSearch: erNav });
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
      const vinder = await Promise.race([netP.catch(() => null), timeoutP]);
      clearTimeout(tid);
      if (vinder) return vinder;
    } catch (err) {
      clearTimeout(tid);
    }
    evt.waitUntil(netP.catch(() => {}));
    return cached;
  }

  try {
    return await netP;
  } catch (err) {
    if (erNav) {
      return (await caches.match("./index.html")) || (await caches.match("./"));
    }
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Google Fonts caches blidt, så de virker offline uden at fejle
  if (url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com") {
    e.respondWith(cacheFoerst(e.request).catch(() => new Response("", { status: 504 })));
    return;
  }

  // Cachér ALDRIG cross-origin kald (fx Cloud Run SSE i fjernbetjening.js)
  if (url.origin !== self.location.origin) return;

  // Cachér ikke foraeldre.html (kræver live-forbindelse til fjernbetjening)
  const base = new URL("./", self.registration.scope).pathname;
  const rel = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname.replace(/^\/+/, "");
  if (rel === "foraeldre.html") return;

  // Tredjepartsbiblioteker (versionsnummer i filnavn): cache-first
  if (/^vendor\//.test(rel)) {
    e.respondWith(cacheFoerst(e.request));
    return;
  }

  // Lyd og billeder: stale-while-revalidate, så fornyede lyde/sprites slår igennem uden manuel cache-tømning
  if (/^(lyd|billeder)\//.test(rel)) {
    e.respondWith(cacheMedOpdatering(e.request, e));
    return;
  }

  // HTML, manifest og JS (inkl. spil/*.js): network-first med 2s timeout og offline-fallback
  const erNav = e.request.mode === "navigate";
  e.respondWith(netFoerst(e.request, erNav, e));
});
