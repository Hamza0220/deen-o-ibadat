/* Deen o Ibadat — Offline Service Worker
 * Caches visited pages, app assets and Quran Foundation mushaf fonts so the
 * reader can open saved pages without an internet connection (for example in
 * the masjid or while travelling).
 *
 * Hard rule (Quran Foundation Developer Terms): cached Quran content and fonts
 * expire after at most 7 days.
 */

const STATIC_CACHE = "dio-static-v1";
const PAGES_CACHE = "dio-pages-v1";
const FONTS_CACHE = "dio-qf-fonts-v1";
const META_CACHE = "dio-meta-v1";
const ALL_CACHES = [STATIC_CACHE, PAGES_CACHE, FONTS_CACHE, META_CACHE];

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days maximum
const MAX_PAGE_ENTRIES = 120;

const PREWARM_ROUTES = ["/dashboard", "/quran", "/prayer", "/duas", "/tasbeeh"];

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
    main { max-width: 28rem; width: 100%; background: var(--card); border: 1px solid var(--line); border-radius: 1.5rem; padding: 1.75rem; text-align: center; }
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
    <p>This page has not been saved on this device yet. Pages you have opened while online remain available for up to 7 days.</p>
    <p class="urdu" lang="ur">آپ آف لائن ہیں اور یہ صفحہ ابھی اس ڈیوائس پر محفوظ نہیں ہوا۔</p>
    <nav>
      <button type="button" class="primary" onclick="location.reload()">Try again</button>
      <a href="/dashboard">Home</a>
      <a href="/quran">Quran</a>
      <a href="/prayer">Prayer</a>
      <a href="/duas">Duas</a>
      <a href="/tasbeeh">Tasbeeh</a>
    </nav>
  </main>
</body>
</html>`;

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
      const extra = keys.slice(0, keys.length - cap);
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

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await Promise.allSettled(
        PREWARM_ROUTES.map(async (route) => {
          const url = new URL(route, self.location.origin).toString();
          const res = await fetch(url, { credentials: "same-origin" });
          if (res.ok) await putTimed(PAGES_CACHE, url, res.clone(), MAX_PAGE_ENTRIES);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !ALL_CACHES.includes(n)).map((n) => caches.delete(n)));
      await Promise.all([pruneExpired(PAGES_CACHE), pruneExpired(FONTS_CACHE)]);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cross-origin: only cache Quran Foundation mushaf WOFF2 fonts (with strict 7-day expiry).
  if (url.origin !== self.location.origin) {
    if (url.origin === "https://verses.quran.foundation") {
      event.respondWith(
        (async () => {
          const hit = await matchTimed(FONTS_CACHE, request);
          if (hit) return hit;
          const res = await fetch(request);
          if (res.ok) await putTimed(FONTS_CACHE, request, res.clone(), 160);
          return res;
        })(),
      );
    }
    return;
  }

  // Same-origin exclusions: SW script, dev HMR, Next.js RSC flight payloads, teacher/admin views, and live/community APIs.
  if (
    url.pathname === "/sw.js" ||
    url.pathname.startsWith("/_next/webpack") ||
    request.headers.get("RSC") === "1" ||
    url.pathname.startsWith("/ask/teacher") ||
    url.pathname.endsWith("/admin") ||
    (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/quran/"))
  ) {
    return;
  }

  // Immutable static bundles, local audio, icons & manifest: Cache-First.
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/audio/") ||
    url.pathname.startsWith("/icon/") ||
    url.pathname === "/apple-icon" ||
    url.pathname === "/favicon.ico" ||
    url.pathname === "/manifest.webmanifest";

  if (isStaticAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok) await cache.put(request, res.clone());
        return res;
      })(),
    );
    return;
  }

  // Read-only Quran APIs (/api/quran/words, /api/quran/tafsir, etc.): Network-First, 7-day cached fallback.
  if (url.pathname.startsWith("/api/quran/")) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          if (res.ok) await putTimed(PAGES_CACHE, request, res.clone(), MAX_PAGE_ENTRIES);
          return res;
        } catch {
          const hit = await matchTimed(PAGES_CACHE, request);
          if (hit) return hit;
          return new Response(
            JSON.stringify({ error: { code: "offline", message: "You are offline and this ayah data is not saved yet." } }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
      })(),
    );
    return;
  }

  // HTML page navigations: Network-First, 7-day cached fallback, or calm offline screen.
  if (request.mode === "navigate") {
    const pageKey = `${url.origin}${url.pathname}${url.search}`;
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          if (res.ok) await putTimed(PAGES_CACHE, pageKey, res.clone(), MAX_PAGE_ENTRIES);
          return res;
        } catch {
          const hit = await matchTimed(PAGES_CACHE, pageKey);
          if (hit) return hit;
          return new Response(OFFLINE_HTML, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
      })(),
    );
  }
});
