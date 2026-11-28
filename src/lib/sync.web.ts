import { useCallback, useSyncExternalStore } from "react";
import { api } from "../../convex/_generated/api";
import { whenAuthReady } from "./auth-ready";
import { convex } from "./convex";
import { chunk, type SyncResult } from "./sync-plan";
import { shrink, takeQueued, type PickedFile } from "./web-import";
import { assetIdFor } from "./web-import-plan";

export { getImportStarted, markImportStarted, useImportStarted } from "./import-started";

// The web has no Screenshots album to sync. "Sync" here uploads the screenshots the person just chose
// (bring.web.tsx queues them). Same shape as sync.ts, so the import screen and pull-to-refresh work unchanged.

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

// Resolves false when the server did not take it (removed earlier, or over the day's allowance).
async function uploadOne(picked: PickedFile): Promise<boolean> {
  const body = await shrink(picked.file);
  const uploadUrl = await convex.mutation(api.screenshots.generateUploadUrl, {});
  const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": body.type || "image/jpeg" }, body });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
  const { storageId } = await res.json();
  return (await convex.mutation(api.screenshots.create, { deviceAssetId: assetIdFor(picked.key), storageId, takenAt: picked.modified })) !== null;
}

// Three at a time: quick on a phone connection without flooding it.
const PARALLEL = 3;

async function uploadQueued(): Promise<SyncResult> {
  const picked = takeQueued();
  const result: SyncResult = { uploaded: 0, failed: 0, skipped: 0 };
  if (picked.length === 0) return result;
  await whenAuthReady();
  // Ask first which are new, so a screenshot already in Shots (or removed from it) is never shrunk or sent again.
  const unknown = new Set<string>();
  for (const ids of chunk(picked.map((p) => assetIdFor(p.key)), 100)) {
    for (const id of await convex.query(api.screenshots.unknownDeviceAssetIds, { deviceAssetIds: ids })) unknown.add(id);
  }
  const todo = picked.filter((p) => unknown.has(assetIdFor(p.key)));
  result.skipped = picked.length - todo.length;
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const item = todo[next++];
      try {
        if (await uploadOne(item)) result.uploaded++;
        else result.skipped++;
      } catch {
        result.failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, todo.length) }, worker));
  return result;
}

let running: Promise<SyncResult> | null = null;

export function runSync(_opts?: { quick?: boolean }): Promise<SyncResult> {
  if (running) return running;
  setState({ status: "syncing", error: null });
  running = uploadQueued()
    .then((result) => {
      setState({ status: "idle", last: result });
      return result;
    })
    .catch((e: unknown) => {
      setState({ status: "error", error: e instanceof Error ? e.message : String(e) });
      throw e;
    })
    .finally(() => {
      running = null;
    });
  return running;
}

export function useSync() {
  const s = useSyncExternalStore(subscribe, () => state);
  const syncNow = useCallback(() => runSync(), []);
  return { status: s.status, error: s.error, syncNow };
}
