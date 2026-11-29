// Shots' service worker. Two jobs:
// 1. Android's "Share → Shots" (the Web Share Target in manifest.webmanifest). A static host cannot receive the
//    shared images, so this worker catches the POST, keeps the files in Cache Storage, and sends the app to Choose
//    screenshots, which picks them up.
// 2. Keep the app's hashed files (JavaScript chunks, fonts, images under _expo/static and assets) so screens open
//    offline once Shots has loaded. Only files whose names carry a content hash are kept, so a new deploy is never
//    hidden behind an old copy: the page itself always comes from the network.
const SHARE_CACHE = "shots-share";
const STATIC_CACHE = "shots-static-v1";
// The pages themselves (the app shell), kept only as an offline fallback: online, a page always comes from the network.
const PAGE_CACHE = "shots-pages-v1";
const BASE = self.location.pathname.replace(/\/sw\.js$/, "");

self.addEventListener("install", (event) => {
  event.waitUntil(
    fetch(`${BASE}/precache.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((urls) => caches.open(STATIC_CACHE).then((c) => c.addAll(urls)))
      .catch(() => undefined)
      // The page that loaded the worker isn't intercepted, so keep the app shell now: an offline visit to any screen
      // then has a page to open (QA-6).
      .then(() => caches.open(PAGE_CACHE).then((c) => c.add(`${BASE}/`)))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});
// A new deploy has new chunk names: drop cached files the new build no longer lists, so old ones don't pile up.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keep = new Set((await (await fetch(`${BASE}/precache.json`)).json()).map((u) => new URL(u, self.location.origin).href));
        const cache = await caches.open(STATIC_CACHE);
        for (const req of await cache.keys()) if (req.url.includes("/_expo/static/js/") && !keep.has(req.url)) await cache.delete(req);
      } catch {
        // Offline or no list: keep what is there.
      }
      await self.clients.claim();
    })(),
  );
});

const hashed = (url) => url.origin === self.location.origin && (url.pathname.startsWith(`${BASE}/_expo/static/`) || url.pathname.startsWith(`${BASE}/assets/`));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Opening or reloading a page: the network first, so a new deploy shows at once. Offline, the last copy of that page,
  // or of the start page, which is the same app shell (docs/QA-5.md: an offline reload showed the browser's error page).
  if (event.request.mode === "navigate" && url.origin === self.location.origin && url.pathname.startsWith(BASE)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGE_CACHE);
        try {
          const res = await fetch(event.request);
          if (res.ok) cache.put(url.pathname, res.clone());
          return res;
        } catch (e) {
          // Every page is the same app shell, so any kept page opens the right screen.
          const any = (await cache.keys())[0];
          return (await cache.match(url.pathname)) || (await cache.match(`${BASE}/`)) || (any && (await cache.match(any))) || Response.error();
        }
      })(),
    );
    return;
  }
  if (event.request.method === "GET" && hashed(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(event.request);
        if (hit) return hit;
        const res = await fetch(event.request);
        if (res.ok) cache.put(event.request, res.clone());
        return res;
      }),
    );
    return;
  }
  if (event.request.method !== "POST" || !url.pathname.endsWith("/share-target")) return;
  event.respondWith(
    (async () => {
      const base = url.pathname.slice(0, -"/share-target".length);
      try {
        const form = await event.request.formData();
        const files = form.getAll("shots").filter((f) => f && typeof f === "object" && "type" in f && f.type.startsWith("image/"));
        const cache = await caches.open(SHARE_CACHE);
        for (const key of await cache.keys()) await cache.delete(key);
        let i = 0;
        for (const file of files.slice(0, 200)) {
          await cache.put(`${base}/shared/${i++}`, new Response(file, { headers: { "content-type": file.type, "x-name": encodeURIComponent(file.name || `shared-${i}`), "x-modified": String(file.lastModified || Date.now()) } }));
        }
      } catch {
        // Nothing usable was shared; Choose screenshots opens empty.
      }
      return Response.redirect(`${base}/bring?shared=1`, 303);
    })(),
  );
});
