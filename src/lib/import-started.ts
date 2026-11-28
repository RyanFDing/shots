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
