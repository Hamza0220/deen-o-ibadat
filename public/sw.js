/* Deen o Ibadat — Offline Service Worker (v3)
 * Caches core app pages, all referenced Next.js JS/CSS/font bundles, the full
 * 5-part Offline Quran Reading Pack (114 Surahs, 30 Paras, all Mushaf page
 * mappings, IndoPak Nastaleeq & Uthmani script, Urdu & English translations),
 * and Quran Foundation mushaf fonts so the installed app and full Quran reader
 * work without an internet connection.
 *
 * Hard rule (Quran Foundation Developer Terms): cached Quran content and fonts
 * strictly expire after at most 7 days.
 */

const STATIC_CACHE = "dio-static-v3";
const PAGES_CACHE = "dio-pages-v3";
const FONTS_CACHE = "dio-qf-fonts-v3";
const META_CACHE = "dio-meta-v3";
const ALL_CACHES = [STATIC_CACHE, PAGES_CACHE, FONTS_CACHE, META_CACHE];

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days strict maximum
const MAX_PAGE_ENTRIES = 260;

// Essential shell routes cached during SW install (including the offline Quran readers).
const INSTALL_ROUTES = [
  "/dashboard",
  "/prayer",
  "/qibla",
  "/quran",
  "/quran/offline",
  "/duas",
  "/tasbeeh",
  "/settings",
  "/asaan",
  "/asaan/quran",
  "/asaan/quran/offline",
];

// Additional offline-capable routes warmed right after activation in small batches.
const BACKGROUND_ROUTES = [
  "/",
  "/more",
  "/calendar",
  "/nights",
  "/eid",
  "/ramadan",
  "/profiles",
  "/sehat",
  "/qaida",
  "/about",
  "/privacy",
  "/terms",
  "/kids",
  "/kids/qaida",
  "/kids/roza",
  "/kids/nekiyan",
  "/tonight",
  "/tonight/1",
  "/quran/indopak-16",
  "/quran/indopak-13",
  "/quran/indopak-15",
  "/quran/madani",
  "/quran/madani-tajweed",
  "/quran/madani-classic",
  "/quran/uthmani",
  "/quran/indopak-16/1",
  "/search",
  "/tracker",
  "/qaza",
  "/zakat",
  "/hadith",
  "/names",
  "/asaan/namaz",
  "/asaan/roza",
  "/asaan/qibla",
  "/asaan/tasbeeh",
  "/asaan/duain",
];

const OFFLINE_QURAN_PACK_URLS = [
  "/api/quran/offline-pack?part=meta",
  "/api/quran/offline-pack?part=indopak",
  "/api/quran/offline-pack?part=uthmani",
  "/api/quran/offline-pack?part=ur",
  "/api/quran/offline-pack?part=en",
];

const CORE_STATIC_URLS = ["/manifest.webmanifest", "/icon/192", "/icon/512", "/apple-icon"];

// Human recordings that are played from this site (Adhan alerts, Noor World letter names). Cached whole so the
// audio element's Range requests can be answered offline.
const CORE_AUDIO_URLS = [
  "/audio/adhan/adhan.mp3",
  ...Array.from({ length: 29 }, (_, i) => `/audio/letters/${String(i + 1).padStart(2, "0")}.mp3`),
];

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Answers a Range request (audio seeking) from a whole cached file. */
async function sliceRange(cached, rangeHeader) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader || "");
  if (!m || (m[1] === "" && m[2] === "")) return cached;
  const blob = await cached.clone().blob();
  const size = blob.size;
  const start = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const end = m[1] === "" || m[2] === "" ? size - 1 : Math.min(size - 1, Number(m[2]));
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  const headers = new Headers(cached.headers);
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  headers.set("Accept-Ranges", "bytes");
  return new Response(blob.slice(start, end + 1), { status: 206, headers });
}

const CORE_MUSHAF_FONTS = [
  "https://verses.quran.foundation/fonts/quran/hafs/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2",
  "https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2",
];

const PROTECTED_PATH_PREFIXES = new Set([
  ...INSTALL_ROUTES,
  ...OFFLINE_QURAN_PACK_URLS,
]);

const STATIC_PATH_RE = /\/_next\/static\/[A-Za-z0-9._~/%+?=&\[\]-]+/g;

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>Offline · Deen o Ibadat</title>
  <style>
    :root { color-scheme: light dark; --bg: #faf7f0; --card: #ffffff; --text: #1e2230; --muted: #5b6070; --accent: #b07d1e; --line: #e6e1d6; }
    @media (prefers-color-scheme: dark) {
      :root { --bg: #11151e; --card: #182036; --text: #edeae2; --muted: #a7abb8; --accent: #e2b04a; --line: #2a3350; }
    }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100svh; display: grid; place-items: center; padding: 1.5rem; background: var(--bg); color: var(--text); font-family: system-ui, -apple-system, sans-serif; }
    main { max-width: 30rem; width: 100%; background: var(--card); border: 1px solid var(--line); border-radius: 1.5rem; padding: 1.75rem; text-align: center; }
    .eyebrow { font-size: 0.75rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); margin: 0; }
    h1 { font-size: 1.6rem; margin: 0.5rem 0 0.75rem; }
    p { font-size: 0.95rem; line-height: 1.6; color: var(--muted); margin: 0 0 1.25rem; }
    .urdu { direction: rtl; font-size: 1.1rem; margin-bottom: 1.25rem; }
    nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }
    a, button { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: 0 1rem; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--text); font-size: 0.875rem; font-weight: 600; text-decoration: none; cursor: pointer; }
    .primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  </style>
</head>
<body>
  <main>
    <p class="eyebrow">Deen o Ibadat · Offline</p>
    <h1>You are offline</h1>
    <p>This specific page requires an internet connection. You can still read the full Quran, check prayer times, find Qibla, read duas, or count tasbeeh offline below.</p>
    <p class="urdu" lang="ur">آپ آف لائن ہیں۔ آپ نیچے مکمل قرآن، نماز کے اوقات، قبلہ، دعائیں اور تسبیح آف لائن استعمال کر سکتے ہیں۔</p>
    <nav>
      <a href="/quran/offline" class="primary">Read Quran Offline</a>
      <a href="/dashboard">Home</a>
      <a href="/prayer">Prayer</a>
      <a href="/qibla">Qibla</a>
      <a href="/duas">Duas</a>
      <a href="/tasbeeh">Tasbeeh</a>
      <a href="/asaan">Asaan Mode</a>
    </nav>
  </main>
</body>
</html>`;

const inFlightStatic = new Map();
let backgroundWarmPromise = null;
let quranPackWarmPromise = null;

function isProtectedEntry(reqUrl) {
  try {
    const parsed = new URL(reqUrl);
    return PROTECTED_PATH_PREFIXES.has(`${parsed.pathname}${parsed.search}`) || PROTECTED_PATH_PREFIXES.has(parsed.pathname);
  } catch {
    return false;
  }
}

async function recordTimestamp(url) {
  const meta = await caches.open(META_CACHE);
  await meta.put(url, new Response(String(Date.now())));
}

async function isFresh(url) {
  const meta = await caches.open(META_CACHE);
  const stamp = await meta.match(url);
  if (!stamp) return false;
  const at = Number(await stamp.text());
  return Number.isFinite(at) && Date.now() - at <= MAX_AGE_MS;
}

async function deleteWithMeta(cacheName, request) {
  const cache = await caches.open(cacheName);
  const meta = await caches.open(META_CACHE);
  const url = typeof request === "string" ? request : request.url;
  await Promise.all([cache.delete(request), meta.delete(url)]);
}

async function putTimed(cacheName, request, response, cap) {
  if (!response || response.status !== 200) return;
  const cache = await caches.open(cacheName);
  const url = typeof request === "string" ? request : request.url;
  await cache.put(request, response);
  await recordTimestamp(url);
  if (cap) {
    const keys = await cache.keys();
    if (keys.length > cap) {
      const evictable = keys.filter((k) => !isProtectedEntry(k.url));
      const excess = keys.length - cap;
      const extra = evictable.slice(0, excess);
      await Promise.all(extra.map((k) => deleteWithMeta(cacheName, k)));
    }
  }
}

async function matchTimed(cacheName, request) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (!cached) return null;
  const url = typeof request === "string" ? request : request.url;
  if (await isFresh(url)) return cached;
  await deleteWithMeta(cacheName, request);
  return null;
}

/** Removes saved pages that still carry the redirect flag (saved by an earlier version); they would not open. */
async function purgeRedirected(cacheName) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(
    keys.map(async (req) => {
      const res = await cache.match(req);
      if (res && res.redirected) await deleteWithMeta(cacheName, req);
    }),
  );
}

async function pruneExpired(cacheName) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(
    keys.map(async (req) => {
      if (!(await isFresh(req.url))) {
        await deleteWithMeta(cacheName, req);
      }
    }),
  );
}

function extractStaticUrls(text) {
  if (!text) return [];
  const matches = text.match(STATIC_PATH_RE);
  return matches ? [...new Set(matches)] : [];
}

function isExcludedPath(pathname) {
  return (
    pathname === "/sw.js" ||
    pathname.startsWith("/_next/webpack") ||
    pathname.startsWith("/_next/turbopack-hmr") ||
    pathname.startsWith("/ask/teacher") ||
    pathname.endsWith("/admin")
  );
}

function isStaticAssetPath(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/audio/") ||
    pathname.startsWith("/icon/") ||
    pathname === "/apple-icon" ||
    pathname === "/favicon.ico" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/opengraph-image" ||
    pathname === "/twitter-image"
  );
}

async function runBatched(items, batchSize, worker) {
  for (let i = 0; i < items.length; i += batchSize) {
    await Promise.allSettled(items.slice(i, i + batchSize).map(worker));
    // Let the page's own requests through between batches so warming never makes the app feel slow.
    await pause(80);
  }
}

async function cacheStaticAsset(pathOrUrl) {
  let fullUrl;
  try {
    const parsed = new URL(pathOrUrl, self.location.origin);
    if (parsed.origin !== self.location.origin || !isStaticAssetPath(parsed.pathname)) return;
    fullUrl = parsed.toString();
  } catch {
    return;
  }

  if (inFlightStatic.has(fullUrl)) return inFlightStatic.get(fullUrl);

  const task = (async () => {
    try {
      const cache = await caches.open(STATIC_CACHE);
      const existing = (await cache.match(fullUrl)) || (await cache.match(fullUrl, { ignoreSearch: true }));
      if (existing) return;

      const res = await fetch(fullUrl, { credentials: "same-origin" });
      if (!res.ok) return;
      await cache.put(fullUrl, res.clone());

      const pathname = new URL(fullUrl).pathname;
      if (pathname.endsWith(".css")) {
        const css = await res.text();
        const nested = extractStaticUrls(css);
        await runBatched(nested, 6, cacheStaticAsset);
      }
    } catch {
      // Ignore transient network errors while prewarming.
    } finally {
      inFlightStatic.delete(fullUrl);
    }
  })();

  inFlightStatic.set(fullUrl, task);
  return task;
}

async function cacheFontUrl(fontUrl) {
  try {
    const parsed = new URL(fontUrl);
    if (parsed.origin !== "https://verses.quran.foundation") return;
    const hit = await matchTimed(FONTS_CACHE, parsed.toString());
    if (hit) return;
    const res = await fetch(parsed.toString(), { mode: "cors" });
    if (res.ok) await putTimed(FONTS_CACHE, parsed.toString(), res, 160);
  } catch {
    // Ignore when offline.
  }
}

/**
 * A copy that is safe to hand back for a page navigation. Browsers refuse a stored answer that still says it came
 * from a redirect ("redirected") when it is used for a navigation, so the flag is dropped.
 */
async function cleanForCache(res) {
  if (!res.redirected) return res.clone();
  const body = await res.clone().blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function warmHtmlRoute(routeOrUrl, forceRefresh = false) {
  let targetUrl;
  try {
    const parsed = new URL(routeOrUrl, self.location.origin);
    if (parsed.origin !== self.location.origin || isExcludedPath(parsed.pathname)) return;
    parsed.searchParams.delete("_rsc");
    targetUrl = `${parsed.origin}${parsed.pathname}${parsed.search}`;
  } catch {
    return;
  }

  if (!forceRefresh) {
    const already = await matchTimed(PAGES_CACHE, targetUrl);
    if (already) return;
  }

  try {
    const res = await fetch(targetUrl, {
      credentials: "same-origin",
      headers: { Accept: "text/html" },
    });
    if (!res.ok) return;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return;

    const finalKey = res.redirected && res.url ? res.url : targetUrl;
    await putTimed(PAGES_CACHE, finalKey, await cleanForCache(res), MAX_PAGE_ENTRIES);

    const html = await res.text();
    const staticRefs = extractStaticUrls(html);
    await runBatched(staticRefs, 6, cacheStaticAsset);
  } catch {
    // Ignore offline / network failure during warm.
  }
}

async function notifyClients(type) {
  try {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) {
      client.postMessage({ type });
    }
  } catch {
    // Ignore.
  }
}

async function warmOfflineQuranPack() {
  if (quranPackWarmPromise) return quranPackWarmPromise;
  quranPackWarmPromise = (async () => {
    try {
      await warmHtmlRoute("/quran/offline", false);
      await warmHtmlRoute("/asaan/quran/offline", false);
      await runBatched(CORE_MUSHAF_FONTS, 2, cacheFontUrl);

      let allOk = true;
      await runBatched(OFFLINE_QURAN_PACK_URLS, 3, async (relUrl) => {
        const fullUrl = new URL(relUrl, self.location.origin).toString();
        const existing = await matchTimed(PAGES_CACHE, fullUrl);
        if (existing) return;
        const res = await fetch(fullUrl, { credentials: "same-origin" });
        if (!res.ok) {
          allOk = false;
          return;
        }
        await putTimed(PAGES_CACHE, fullUrl, res, MAX_PAGE_ENTRIES);
      });

      if (allOk) {
        await notifyClients("QURAN_OFFLINE_READY");
      }
    } catch {
      // Ignore network errors while offline.
    } finally {
      quranPackWarmPromise = null;
    }
  })();
  return quranPackWarmPromise;
}

function scheduleBackgroundWarm() {
  if (backgroundWarmPromise) return backgroundWarmPromise;
  backgroundWarmPromise = (async () => {
    try {
      await runBatched(CORE_STATIC_URLS, 2, cacheStaticAsset);
      await runBatched(INSTALL_ROUTES, 2, (r) => warmHtmlRoute(r, false));
      await notifyClients("OFFLINE_READY");
      await runBatched(BACKGROUND_ROUTES, 2, (r) => warmHtmlRoute(r, false));
      await runBatched(CORE_AUDIO_URLS, 2, cacheStaticAsset);
      await warmOfflineQuranPack();
      await notifyClients("OFFLINE_READY");
    } finally {
      backgroundWarmPromise = null;
    }
  })();
  return backgroundWarmPromise;
}

function offlineQuranRedirectFor(url) {
  const path = url.pathname;
  const fullTarget = `${url.pathname}${url.search}`;

  if (path.startsWith("/asaan/quran/") && path !== "/asaan/quran/offline") {
    return `${url.origin}/asaan/quran/offline?target=${encodeURIComponent(fullTarget)}`;
  }

  if (
    (path.startsWith("/quran/") && path !== "/quran/offline") ||
    path === "/api/quran/goto" ||
    path.startsWith("/tonight/")
  ) {
    return `${url.origin}/quran/offline?target=${encodeURIComponent(fullTarget)}`;
  }

  return null;
}

// Installing stays tiny so the first visit is never slowed down; the pages and the Quran pack are saved later,
// in small steps, once the page has finished loading and the device is idle (see OfflineSupport).
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await runBatched(CORE_STATIC_URLS, 4, cacheStaticAsset);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !ALL_CACHES.includes(n)).map((n) => caches.delete(n)));
      await Promise.all([pruneExpired(PAGES_CACHE), pruneExpired(FONTS_CACHE), purgeRedirected(PAGES_CACHE)]);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "WARM_CLIENT_ASSETS") {
    event.waitUntil(
      (async () => {
        const staticUrls = Array.isArray(data.staticUrls) ? data.staticUrls : [];
        const fontUrls = Array.isArray(data.fontUrls) ? data.fontUrls : [];
        await runBatched(staticUrls, 6, cacheStaticAsset);
        await runBatched(fontUrls, 2, cacheFontUrl);
        if (typeof data.pageUrl === "string" && data.pageUrl) {
          await warmHtmlRoute(data.pageUrl, false);
        }
        await scheduleBackgroundWarm();
      })(),
    );
  } else if (data.type === "DOWNLOAD_QURAN_PACK") {
    event.waitUntil(warmOfflineQuranPack());
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cross-origin: cache Quran Foundation mushaf WOFF2 fonts with strict 7-day expiry.
  if (url.origin !== self.location.origin) {
    if (url.origin === "https://verses.quran.foundation") {
      event.respondWith(
        (async () => {
          const hit = (await matchTimed(FONTS_CACHE, request)) || (await matchTimed(FONTS_CACHE, url.toString()));
          if (hit) return hit;
          try {
            const res = await fetch(request);
            if (res.ok) await putTimed(FONTS_CACHE, url.toString(), res.clone(), 160);
            return res;
          } catch {
            return new Response(null, { status: 503 });
          }
        })(),
      );
    }
    return;
  }

  // Never cache SW script, dev HMR, teacher/admin routes, or live community APIs.
  if (
    isExcludedPath(url.pathname) ||
    (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/quran/"))
  ) {
    return;
  }

  // Immutable static bundles, local audio, icons & manifest: Cache-First with ignoreSearch fallback.
  if (isStaticAssetPath(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const hit =
          (await cache.match(`${url.origin}${url.pathname}${url.search}`)) ||
          (await cache.match(`${url.origin}${url.pathname}`, { ignoreSearch: true }));
        if (hit) {
          const range = request.headers.get("range");
          return range ? await sliceRange(hit, range) : hit;
        }
        try {
          const res = await fetch(request);
          // Only whole answers can be stored: a partial (206) answer to an audio Range request cannot.
          if (res.status === 200) {
            try {
              await cache.put(`${url.origin}${url.pathname}${url.search}`, res.clone());
            } catch {
              // Storage full: still play it.
            }
          }
          return res;
        } catch {
          return new Response(null, { status: 503 });
        }
      })(),
    );
    return;
  }

  // Offline Quran Pack JSON parts: Cache-First (7-day timed) for instant offline & online speed!
  if (url.pathname === "/api/quran/offline-pack") {
    const fullKey = `${url.origin}${url.pathname}${url.search}`;
    event.respondWith(
      (async () => {
        const hit = (await matchTimed(PAGES_CACHE, fullKey)) || (await matchTimed(PAGES_CACHE, request));
        if (hit) return hit;
        try {
          const res = await fetch(request);
          if (res.ok) await putTimed(PAGES_CACHE, fullKey, res.clone(), MAX_PAGE_ENTRIES);
          return res;
        } catch {
          return new Response(
            JSON.stringify({ error: { code: "offline", message: "Offline Quran pack is not downloaded yet." } }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
      })(),
    );
    return;
  }

  // Other read-only Quran JSON APIs (excluding /api/quran/goto redirect links): Network-First, 7-day cached fallback.
  if (url.pathname.startsWith("/api/quran/") && url.pathname !== "/api/quran/goto") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          if (res.ok) await putTimed(PAGES_CACHE, request, res.clone(), MAX_PAGE_ENTRIES);
          return res;
        } catch {
          const hit = (await matchTimed(PAGES_CACHE, request)) || (await matchTimed(PAGES_CACHE, url.toString()));
          if (hit) return hit;
          return new Response(
            JSON.stringify({
              error: { code: "offline", message: "You are offline and this ayah data is not saved yet." },
            }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
      })(),
    );
    return;
  }

  // Next.js App Router client RSC requests.
  if (request.headers.get("RSC") === "1") {
    const isPrefetch =
      request.headers.has("Next-Router-Prefetch") || request.headers.has("Next-Router-Segment-Prefetch");
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          if (isPrefetch) {
            return new Response(null, { status: 503 });
          }
          const cleanUrl = new URL(url.toString());
          cleanUrl.searchParams.delete("_rsc");
          const cleanKey = `${cleanUrl.origin}${cleanUrl.pathname}${cleanUrl.search}`;
          const hit =
            (await matchTimed(PAGES_CACHE, cleanKey)) ||
            (await matchTimed(PAGES_CACHE, `${cleanUrl.origin}${cleanUrl.pathname}`)) ||
            (await matchTimed(PAGES_CACHE, `${cleanUrl.origin}/quran/offline`));
          if (hit) return hit;
          return new Response(OFFLINE_HTML, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  // HTML document navigations: Network-First -> exact cached page -> Offline Quran Reader redirect -> OFFLINE_HTML.
  if (request.mode === "navigate") {
    const cleanUrl = new URL(url.toString());
    cleanUrl.searchParams.delete("_rsc");
    const pageKey = `${cleanUrl.origin}${cleanUrl.pathname}${cleanUrl.search}`;

    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) {
            const storeKey = res.redirected && res.url ? res.url : pageKey;
            const forCache = await cleanForCache(res);
            const forAssets = res.clone();
            event.waitUntil(
              (async () => {
                await putTimed(PAGES_CACHE, storeKey, forCache, MAX_PAGE_ENTRIES);
                const html = await forAssets.text();
                await runBatched(extractStaticUrls(html), 6, cacheStaticAsset);
              })(),
            );
          }
          return res;
        } catch {
          const exactHit = await matchTimed(PAGES_CACHE, pageKey);
          if (exactHit) return exactHit;

          // Ignore query string when serving the offline reader shells themselves (/quran/offline?target=...).
          if (cleanUrl.pathname === "/quran/offline" || cleanUrl.pathname === "/asaan/quran/offline") {
            const shellHit = await matchTimed(PAGES_CACHE, `${cleanUrl.origin}${cleanUrl.pathname}`);
            if (shellHit) return shellHit;
          }

          // Pages that only redirect on the server (this one goes to Noor World's Qaida) are followed here too.
          if (cleanUrl.pathname === "/qaida") {
            return Response.redirect(`${cleanUrl.origin}/kids/qaida`, 302);
          }

          // Any uncached Mushaf page, Surah/Para list, goto jump, Asaan Surah, or Tonight Juz opens in the Offline Quran Reader!
          const redirectTarget = offlineQuranRedirectFor(cleanUrl);
          if (redirectTarget) {
            return Response.redirect(redirectTarget, 302);
          }

          const byPathHit = await matchTimed(PAGES_CACHE, `${cleanUrl.origin}${cleanUrl.pathname}`);
          if (byPathHit) return byPathHit;

          // A Noor World or Asaan page that was never opened: show that section's saved home instead of an error.
          const sectionHome = cleanUrl.pathname.startsWith("/kids/")
            ? "/kids"
            : cleanUrl.pathname.startsWith("/asaan/")
              ? "/asaan"
              : null;
          if (sectionHome) {
            const hub = await matchTimed(PAGES_CACHE, `${cleanUrl.origin}${sectionHome}`);
            if (hub) return hub;
          }

          return new Response(OFFLINE_HTML, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
      })(),
    );
  }
});
