import { useConvexAuth, useMutation } from "convex/react";
import * as Notifications from "expo-notifications";
import { addListener as addLibraryListener } from "expo-media-library";
import { type Href, useRouter } from "expo-router";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { api } from "../../convex/_generated/api";
import { convex } from "./convex";
import { screenshotIdFromData, shotRoute } from "./notification-plan";
import { syncReminderNotifications } from "./notifications";
import { shouldCallAppOpened } from "./lifecycle-plan";
import { getAutoRead } from "./auto-read";
import { getPhotoAccess, hasPhotoAccess } from "./photos";
import { getImportStarted, runSync } from "./sync";

const LIBRARY_CHANGE_DEBOUNCE_MS = 1500;

// Web only: when appOpened last ran in this page load, and when the tab was last hidden.
let lastAppOpened: number | null = null;
let hiddenAt: number | null = null;

export const upcomingReminders = () => convex.query(api.reminders.upcoming, { after: Date.now() });

// Mount once in the root layout, inside the Convex provider. Renders nothing.
// After sign-in: on launch and every return to the foreground it calls today.appOpened, brings the phone's
// reminder notifications in line with the server and, once the import has been started and "Read new
// screenshots automatically" is on, syncs the album. While the app is open it syncs on library changes.
// A tap on a reminder notification routes to /shot/<screenshotId>.
export function AppLifecycle() {
  const { isAuthenticated } = useConvexAuth();
  const appOpened = useMutation(api.today.appOpened);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) return;
    const syncIfStarted = async () => {
      if ((await getImportStarted()) && (await getAutoRead())) await runSync({ quick: true }).catch(() => undefined);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let library: { remove(): void } | undefined;
    let disposed = false;
    // Registering a photo-library observer makes iOS show the photo prompt when access is still
    // undetermined, so only listen once access has been granted on the priming screen.
    const listenToLibrary = async () => {
      if (library || !hasPhotoAccess(await getPhotoAccess().catch(() => null)) || disposed) return;
      try {
        library = addLibraryListener(() => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (AppState.currentState === "active") void syncIfStarted();
          }, LIBRARY_CHANGE_DEBOUNCE_MS);
        });
      } catch {
        library = undefined;
      }
    };
    const onActive = () => {
      // On the web, going to another tab and back must not move lastOpenedAt (it would empty "Just in"): call once per
      // page load, then again only after the tab was hidden for 30 minutes (or 12 hours have passed).
      const now = Date.now();
      if (Platform.OS !== "web" || shouldCallAppOpened(now, lastAppOpened, hiddenAt)) {
        lastAppOpened = now;
        appOpened({ tzOffsetMinutes: new Date().getTimezoneOffset(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }).catch(() => undefined);
      }
      hiddenAt = null;
      syncReminderNotifications(upcomingReminders).catch(() => undefined);
      void syncIfStarted();
      void listenToLibrary();
    };
    onActive();
    // A web tab left visible for days never becomes "active" again, so check hourly for the 12-hour call
    // (docs/SECURITY.md pass 2), so retention's lastOpenedAt still moves for someone who keeps Shots open.
    const stale =
      Platform.OS === "web"
        ? setInterval(() => {
            const now = Date.now();
            if (hiddenAt === null && shouldCallAppOpened(now, lastAppOpened, null)) {
              lastAppOpened = now;
              appOpened({ tzOffsetMinutes: new Date().getTimezoneOffset(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }).catch(() => undefined);
            }
          }, 60 * 60 * 1000)
        : undefined;
    const appState = AppState.addEventListener("change", (s) => {
      if (s === "active") onActive();
      else hiddenAt ??= Date.now();
    });
    return () => {
      lastAppOpened = null;
      disposed = true;
      appState.remove();
      if (stale) clearInterval(stale);
      library?.remove();
      clearTimeout(timer);
    };
  }, [isAuthenticated, appOpened]);

  useEffect(() => {
    if (!isAuthenticated || Platform.OS === "web") return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const id = screenshotIdFromData(response?.notification.request.content.data);
      if (!id) return;
      Notifications.clearLastNotificationResponse();
      router.push(shotRoute(id) as Href);
    };
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [isAuthenticated, router]);

  return null;
}
