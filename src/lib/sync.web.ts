import { useCallback, useSyncExternalStore } from "react";
import { api } from "../../convex/_generated/api";
import { whenAuthReady } from "./auth-ready";
import { convex } from "./convex";
import { chunk, type SyncResult } from "./sync-plan";
import { DecodeError, queuePicked, shrink, takeQueued, type PickedFile } from "./web-import";
import { assetIdFor } from "./web-import-plan";
import { setPickPending } from "./import-started";

export { getImportStarted, markImportStarted, useImportStarted } from "./import-started";

// The web has no Screenshots album to sync. "Sync" here uploads the screenshots the person just chose
// (bring.web.tsx queues them). Same shape as sync.ts, so the import screen and pull-to-refresh work unchanged.

export type SyncStatus = "idle" | "syncing" | "error";
// unopenable: picks this browser could not open as an image (HEIC outside Safari). They are dropped, not retried.
export type WebSyncResult = SyncResult & { unopenable?: number };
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

// What the server did with one upload: took it, or did not (removed earlier, not usable), or declined it for the
// day's allowance until resetsAt.
type Outcome = { kind: "taken" | "skipped" } | { kind: "capped"; resetsAt: number };

async function uploadOne(picked: PickedFile): Promise<Outcome> {
  const body = await shrink(picked.file);
  const uploadUrl = await convex.mutation(api.screenshots.generateUploadUrl, {});
  const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": body.type || "image/jpeg" }, body });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
  const { storageId } = await res.json();
  const added = await convex.mutation(api.screenshots.add, { deviceAssetId: assetIdFor(picked.key), storageId, takenAt: picked.modified, ...(picked.dateUnknown ? { takenAtUnknown: true } : {}) });
  if (added.kind === "capped") return { kind: "capped", resetsAt: added.resetsAt };
  return { kind: added.kind === "added" ? "taken" : "skipped" };
}

// Three at a time: quick on a phone connection without flooding it.
const PARALLEL = 3;

// Screenshots chosen while a run is going are taken by the same run (the loop), so the import screen that asked
// for them waits for them too. One that fails to upload goes back in the queue, so Try again sends it.
async function uploadQueued(): Promise<WebSyncResult> {
  const result: WebSyncResult = { uploaded: 0, failed: 0, skipped: 0 };
  const failedPicks: PickedFile[] = [];
  try {
    for (let picked = takeQueued(); picked.length > 0; picked = takeQueued()) {
      await whenAuthReady();
      // Ask first which are new, so a screenshot already in Shots (or removed from it) is never shrunk or sent again.
      let todo: PickedFile[];
      try {
        const unknown = new Set<string>();
        for (const ids of chunk(picked.map((p) => assetIdFor(p.key)), 100)) {
          for (const id of await convex.query(api.screenshots.unknownDeviceAssetIds, { deviceAssetIds: ids })) unknown.add(id);
        }
        todo = picked.filter((p) => unknown.has(assetIdFor(p.key)));
      } catch (e) {
        failedPicks.push(...picked);
        throw e;
      }
      result.skipped += picked.length - todo.length;
      let next = 0;
      const worker = async () => {
        while (next < todo.length) {
          const item = todo[next++];
          try {
            const outcome = await uploadOne(item);
            if (outcome.kind === "taken") result.uploaded++;
            else if (outcome.kind === "capped") {
              result.capped = (result.capped ?? 0) + 1;
              result.resetsAt = outcome.resetsAt;
            } else result.skipped++;
            // The first upload is in, so the pick no longer depends on this tab staying open.
            void setPickPending(false);
          } catch (e) {
            if (e instanceof DecodeError) {
              result.unopenable = (result.unopenable ?? 0) + 1;
              continue;
            }
            result.failed++;
            failedPicks.push(item);
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(PARALLEL, todo.length) }, worker));
    }
  } finally {
    if (failedPicks.length > 0) queuePicked(failedPicks);
    else void setPickPending(false);
  }
  return result;
}

let running: Promise<WebSyncResult> | null = null;

export function runSync(_opts?: { quick?: boolean }): Promise<WebSyncResult> {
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
