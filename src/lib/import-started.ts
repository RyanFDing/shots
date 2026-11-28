import { useSyncExternalStore } from "react";
import * as SecureStore from "./kv";

// Whether the user has tapped "Bring in my screenshots". Kept on the device; lifecycle syncs only after it.
const IMPORT_STARTED_KEY = "psst.importStarted";
let importStarted: boolean | null = null;
const importListeners = new Set<() => void>();
let loading: Promise<boolean> | null = null;

export function getImportStarted(): Promise<boolean> {
  if (importStarted !== null) return Promise.resolve(importStarted);
  loading ??= SecureStore.getItemAsync(IMPORT_STARTED_KEY)
    .then((v) => v === "1")
    .catch(() => false)
    .then((v) => {
      importStarted ??= v;
      importListeners.forEach((l) => l());
      return importStarted;
    });
  return loading;
}

export async function markImportStarted() {
  importStarted = true;
  importListeners.forEach((l) => l());
  await SecureStore.setItemAsync(IMPORT_STARTED_KEY, "1").catch(() => undefined);
}

// started is null until read from the device.
export function useImportStarted() {
  const started = useSyncExternalStore(
    (l) => {
      importListeners.add(l);
      void getImportStarted();
      return () => importListeners.delete(l);
    },
    () => importStarted,
  );
  return { started, markStarted: markImportStarted };
}

// Set when picks are queued for upload and cleared once one has gone up (or none were left to send). The queue is
// in memory only, so a flag still set on the next visit means a pick was lost with a closed tab.
const PICK_PENDING_KEY = "psst.pickPending";

export const setPickPending = (pending: boolean) =>
  (pending ? SecureStore.setItemAsync(PICK_PENDING_KEY, "1") : SecureStore.deleteItemAsync(PICK_PENDING_KEY)).catch(() => undefined);

export const getPickPending = () =>
  SecureStore.getItemAsync(PICK_PENDING_KEY)
    .then((v) => v === "1")
    .catch(() => false);
