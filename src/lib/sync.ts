import * as SecureStore from "./kv";
import { useCallback, useSyncExternalStore } from "react";
import { api } from "../../convex/_generated/api";
import { convex } from "./convex";
import { getPhotoAccess, getReadAllPhotos, listCandidates, prepareForUpload } from "./photos";
import { File } from "expo-file-system";
import { syncLibrary, type SyncResult } from "./sync-plan";

export type SyncStatus = "idle" | "syncing" | "error";
export type { SyncResult };
type SyncState = { status: SyncStatus; error: string | null; last: SyncResult | null };

let state: SyncState = { status: "idle", error: null, last: null };
const listeners = new Set<() => void>();
function setState(next: Partial<SyncState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

// The day's allowance as this pass found it. Once the server says "capped", the rest of the pass uploads nothing:
// every later one would be refused too, after a full upload the server throws away.
type CapState = { count: number; resetsAt?: number };

// Uploads one screenshot. Resolves false when the server did not take it.
async function uploadOne(asset: Awaited<ReturnType<typeof listCandidates>>[number], cap: CapState): Promise<boolean> {
  if (cap.count > 0) {
    cap.count++;
    return false;
  }
  const { uri, takenAt } = await prepareForUpload(asset);
  try {
    const body = await (await fetch(uri)).blob();
    const uploadUrl = await convex.mutation(api.screenshots.generateUploadUrl, {});
    const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body });
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    const { storageId } = await res.json();
    // "removed": the person removed this screenshot from Shots. "capped": over the allowance until resetsAt, which
    // the import screen says (before, the iPhone called `create`, which hid the cap and said nothing).
    const added = await convex.mutation(api.screenshots.add, { deviceAssetId: asset.id, storageId, takenAt });
    if (added.kind === "capped") {
      cap.count++;
      cap.resetsAt = added.resetsAt;
    }
    return added.kind === "added" || added.kind === "exists";
  } finally {
    discardResized(uri);
  }
}

// prepareForUpload writes a resized JPEG to the cache for each screenshot. Delete it once the upload is over,
// or a large import leaves hundreds of megabytes behind. This is the copy, never the photo in the library.
function discardResized(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // The system clears the cache directory by itself when space runs low.
  }
}

let running: Promise<SyncResult> | null = null;
let again: { quick: boolean } | null = null;

// See syncLibrary for what the checkpoint means.
const CHECKPOINT_KEY = "psst.fullSyncFor";

async function syncOnce(wantQuick: boolean): Promise<SyncResult> {
  const [{ limit }, access] = await Promise.all([convex.query(api.sync.importInfo, {}), getPhotoAccess()]);
  const cap: CapState = { count: 0 };
  const result = await syncLibrary(
    {
      limit,
      access,
      list: (count) => listCandidates(getReadAllPhotos(), count),
      askUnknown: (deviceAssetIds) => convex.query(api.screenshots.unknownDeviceAssetIds, { deviceAssetIds }),
      upload: (asset) => uploadOne(asset, cap),
      getCheckpoint: () => SecureStore.getItemAsync(CHECKPOINT_KEY).catch(() => null),
      setCheckpoint: async (key) => {
        await (key === null ? SecureStore.deleteItemAsync(CHECKPOINT_KEY) : SecureStore.setItemAsync(CHECKPOINT_KEY, key)).catch(() => undefined);
      },
    },
    wantQuick,
  );
  return cap.count > 0 ? { ...result, capped: cap.count, resetsAt: cap.resetsAt } : result;
}

// Runs one sync at a time. A call while a sync runs queues exactly one more pass, so a screenshot
// taken mid-sync is still picked up. The queued pass is a full one if any caller asked for a full one.
export function runSync(opts?: { quick?: boolean }): Promise<SyncResult> {
  const quick = opts?.quick === true;
  if (running) {
    again = { quick: quick && (again?.quick ?? true) };
    return running;
  }
  setState({ status: "syncing", error: null });
  running = (async () => {
    try {
      let result = await syncOnce(quick);
      while (again) {
        const next = again;
        again = null;
        const more = await syncOnce(next.quick);
        // capped comes from the last pass only: a capped screenshot stays unknown to the server, so the next pass
        // meets (and counts) the same ones again.
        result = { uploaded: result.uploaded + more.uploaded, failed: result.failed + more.failed, skipped: more.skipped, ...(more.capped ? { capped: more.capped, resetsAt: more.resetsAt } : {}) };
      }
      setState({ status: "idle", last: result });
      return result;
    } catch (e) {
      setState({ status: "error", error: e instanceof Error ? e.message : String(e) });
      throw e;
    } finally {
      running = null;
      again = null;
    }
  })();
  return running;
}

export function useSync() {
  const s = useSyncExternalStore(subscribe, () => state);
  const syncNow = useCallback(() => runSync(), []);
  return { status: s.status, error: s.error, syncNow };
}

export { getImportStarted, markImportStarted, useImportStarted } from "./import-started";
