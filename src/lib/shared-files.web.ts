// The web side of Android's "Share → Shots": register the service worker, and read the images it kept.
const BASE = (process.env.EXPO_BASE_URL ?? "").replace(/\/+$/, "");
const SHARE_CACHE = "shots-share";

export function registerShareTarget() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || typeof location === "undefined") return;
  // Not on a dev server: the worker would outlive reloads and confuse hot reload.
  if (location.hostname === "localhost" && location.port === "8081") return;
  navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).catch(() => undefined);
}

// The shared images, once: they are removed from the cache as they are read.
export async function takeSharedFiles(): Promise<File[]> {
  if (typeof caches === "undefined") return [];
  try {
    const cache = await caches.open(SHARE_CACHE);
    const files: File[] = [];
    for (const req of await cache.keys()) {
      const res = await cache.match(req);
      await cache.delete(req);
      if (!res) continue;
      const blob = await res.blob();
      const name = decodeURIComponent(res.headers.get("x-name") ?? "shared");
      files.push(new File([blob], name, { type: blob.type, lastModified: Number(res.headers.get("x-modified")) || Date.now() }));
    }
    return files;
  } catch {
    return [];
  }
}
