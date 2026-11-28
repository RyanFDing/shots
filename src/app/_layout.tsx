import { ConvexAuthProvider, useAuthActions } from "@convex-dev/auth/react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useConvexAuth } from "convex/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { BackButton } from "@/components/BackButton";
import { OfflineBoundary } from "@/components/OfflineBoundary";
import { SampleBanner } from "@/components/SampleBanner";
import { DevHotspot } from "@/components/dev/DevHotspot";
import { LoadingView, MessageView } from "@/components/state-views";
import { useStickerFonts } from "@/design";
import { usePalette, usePsstFonts } from "@/design/psst";
import { convex } from "@/lib/convex";
import { setConnectionError } from "@/lib/connection-error";
import { AppLifecycle } from "@/lib/lifecycle";
import { SAMPLE_DATA_WHEN_OFFLINE, setOffline, useOffline } from "@/lib/offline";
import { preloadSfx } from "@/lib/sfx";
import { secureStorage } from "@/lib/secure-storage";

// How long sign-in may take before the app stops waiting. A demo build then switches to sample data;
// every other build shows a retry screen, and carries on by itself if sign-in finishes late.
const SIGN_IN_TIMEOUT_MS = SAMPLE_DATA_WHEN_OFFLINE ? 4000 : 12000;

// No sign-up: the first launch silently creates an anonymous Convex Auth user and the
// session token is kept in the keychain, so every later launch is the same user.
function AnonymousSession({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signIn } = useAuthActions();
  const offline = useOffline();
  const [failed, setFailed] = useState(false);
  const signingIn = useRef(false);

  const giveUp = useCallback((message: string) => {
    setConnectionError(message);
    if (SAMPLE_DATA_WHEN_OFFLINE) setOffline(message);
    else setFailed(true);
  }, []);

  // One sign-in at a time: a second anonymous sign-in while the first is still on its way would create a second, empty user.
  useEffect(() => {
    if (isLoading || isAuthenticated || offline || failed || signingIn.current) return;
    signingIn.current = true;
    signIn("anonymous")
      .catch((e: unknown) => giveUp(e instanceof Error ? e.message : String(e)))
      .finally(() => {
        signingIn.current = false;
      });
  }, [isLoading, isAuthenticated, offline, failed, signIn, giveUp]);

  useEffect(() => {
    if (isAuthenticated || offline || failed) return;
    const timer = setTimeout(() => giveUp("Timed out while signing in"), SIGN_IN_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isAuthenticated, offline, failed, giveUp]);

  // Signed in after all (a slow sign-in that finished late): forget the failure, so losing the session later starts a fresh sign-in.
  if (isAuthenticated && failed) setFailed(false);

  if (isAuthenticated || offline) return <>{children}</>;
  if (failed) return <MessageView title="Can't reach Shots." body="Check your connection, then try again." actionLabel="Try again" onAction={() => setFailed(false)} />;
  return <LoadingView label="Getting things ready…" />;
}

type SheetOptions = NonNullable<ComponentProps<typeof Stack.Screen>["options"]>;

// A solid "Back" pill in the native stack header, over a transparent bar; the header keeps it inside the safe area.
const backHeader: SheetOptions = { headerShown: true, headerTransparent: true, title: "", headerShadowVisible: false, headerLeft: () => <BackButton /> };

const devModal: SheetOptions = { presentation: "modal", headerShown: false };

export default function RootLayout() {
  useStickerFonts();
  usePsstFonts();
  useEffect(() => {
    preloadSfx();
  }, []);
  const pal = usePalette();
  const sheet = useMemo<SheetOptions>(
    () => ({ presentation: "formSheet", headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: [0.95], sheetCornerRadius: 24, contentStyle: { backgroundColor: pal.paper } }),
    [pal.paper],
  );
  const settingsSheet = useMemo<SheetOptions>(
    () => ({ presentation: "formSheet", headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: [0.94, 1], sheetInitialDetentIndex: 0, sheetExpandsWhenScrolledToEdge: true, contentStyle: { backgroundColor: pal.paper } }),
    [pal.paper],
  );
  const notificationsSheet = useMemo<SheetOptions>(
    () => ({ presentation: "formSheet", headerShown: false, sheetAllowedDetents: [0.6, 1], sheetInitialDetentIndex: 0, sheetGrabberVisible: true, sheetCornerRadius: 24, sheetExpandsWhenScrolledToEdge: true, contentStyle: { backgroundColor: pal.paper } }),
    [pal.paper],
  );
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SampleBanner />
      <ConvexAuthProvider client={convex} storage={secureStorage}>
        <DevHotspot>
          <AnonymousSession>
            <AppLifecycle />
            <OfflineBoundary>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: pal.paper } }}>
                <Stack.Screen name="remind/[id]" options={sheet} />
                <Stack.Screen name="act/[id]" options={sheet} />
                <Stack.Screen name="act/flight-status" options={sheet} />
                <Stack.Screen name="settings" options={settingsSheet} />
                <Stack.Screen name="notifications" options={notificationsSheet} />
                <Stack.Screen name="dev" options={devModal} />
                <Stack.Screen name="shot/[id]" options={backHeader} />
                <Stack.Screen name="room/[key]" options={backHeader} />
              </Stack>
            </OfflineBoundary>
          </AnonymousSession>
        </DevHotspot>
      </ConvexAuthProvider>
    </GestureHandlerRootView>
  );
}
