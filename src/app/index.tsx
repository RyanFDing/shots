import { Redirect } from "expo-router";
import { LoadingView } from "@/components/state-views";
import { useOffline } from "@/lib/offline";
import { hasPhotoAccess, usePhotoAccess } from "@/lib/photos";
import { useImportStarted } from "@/lib/sync";

export default function Entry() {
  const { access } = usePhotoAccess();
  const { started } = useImportStarted();
  const offline = useOffline();
  if (offline) return <Redirect href="/today" />;
  if (access === null || started === null) return <LoadingView label="Loading…" />;
  // The keychain (and so `started`) survives deleting the app; the Photos permission doesn't. After a reinstall,
  // access is back to "undetermined", so go through Welcome and the Photos explainer again instead of an empty Today.
  if (started && access !== "undetermined") return <Redirect href="/today" />;
  if (hasPhotoAccess(access)) return <Redirect href="/bring" />;
  return <Redirect href="/welcome" />;
}
