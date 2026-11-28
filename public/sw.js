// Shots' service worker. One job: Android's "Share → Shots" (the Web Share Target in manifest.webmanifest).
// A static host cannot receive the shared images, so this worker catches the POST, keeps the files in the
// browser's Cache Storage, and sends the app to Choose screenshots, which picks them up.
// It caches nothing else, so a new deploy is never hidden behind an old copy.
const SHARE_CACHE = "shots-share";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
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
