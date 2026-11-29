import { ConvexAuthProvider, useAuthActions } from "@convex-dev/auth/react";
import { Redirect, Stack, usePathname } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useConvexAuth } from "convex/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { Platform, View } from "react-native";
import { BackButton } from "@/components/BackButton";
import { OfflineBoundary } from "@/components/OfflineBoundary";
import { SampleBanner } from "@/components/SampleBanner";
import { WebFrame } from "@/components/WebFrame";
import { DevHotspot } from "@/components/dev/DevHotspot";
import { LoadingView, MessageView } from "@/components/state-views";
import { useStickerFonts } from "@/design";
import { usePalette, usePsstFonts } from "@/design/psst";
import { convex } from "@/lib/convex";
import { setConnectionError } from "@/lib/connection-error";
import { AppLifecycle } from "@/lib/lifecycle";
import { SAMPLE_DATA_WHEN_OFFLINE, setOffline, useOffline } from "@/lib/offline";
import { preloadSfx } from "@/lib/sfx";
import { registerShareTarget } from "@/lib/shared-files";
import { useRouteFocus } from "@/lib/route-focus";
import { secureStorage } from "@/lib/secure-storage";
import { useImportStarted } from "@/lib/import-started";
import { markAuthReady } from "@/lib/auth-ready";
import { enterSampleMode } from "@/lib/sample-mode";

// Web screens that work before someone has an account.
const NO_ACCOUNT_PATHS = new Set(["/", "/welcome", "/bring", "/import", "/recover", "/settings", "/about", "/privacy"]);
// Library screens: without an account they have nothing to show, so they send people to Welcome. Any other address
// is left alone, so the not-found page can show.
const LIBRARY_PATH = /^\/(today|rooms|ask|notes|you|keepers-card|upgrade|siri|room|shot|album|remind|act)(\/|$)/;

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
  // The server refused a new account because too many were made this hour (convex/auth.ts SIGNUPS_BUSY).
  const [busy, setBusy] = useState(false);
  const signingIn = useRef(false);
  // On the web the account is made only when someone chooses screenshots of their own (or opens a recovery link),
  // so a visitor who only looks around, or only tries the sample, never gets one. Until then the welcome screens
  // render without a session; none of them query the server.
  const { started } = useImportStarted();
  const pathname = usePathname();
  const [waited, setWaited] = useState(false);
  if (Platform.OS === "web" && started === false && !isAuthenticated && !waited) setWaited(true);
  // Once this page load has shown screens without a session, it keeps showing them while the account is made,
  // so choosing screenshots flows straight into the import screen (which waits for the session) without a reload.
  const deferred = waited && !isAuthenticated && started !== true;
  const signingInLate = waited && !isAuthenticated && started === true;

  const giveUp = useCallback((message: string) => {
    setConnectionError(message);
    if (SAMPLE_DATA_WHEN_OFFLINE) setOffline(message);
    else setFailed(true);
  }, []);

  // One sign-in at a time: a second anonymous sign-in while the first is still on its way would create a second, empty user.
  useEffect(() => {
    if (isLoading || isAuthenticated || offline || failed || deferred || started === null || signingIn.current) return;
    signingIn.current = true;
    signIn("anonymous")
      .catch((e: unknown) => {
        // The server's sentence comes as ConvexError data; production hides plain error messages.
        const data = (e as { data?: unknown } | null)?.data;
        const message = typeof data === "string" ? data : e instanceof Error ? e.message : String(e);
        setBusy(message.includes("Shots is busy"));
        giveUp(message);
      })
      .finally(() => {
        signingIn.current = false;
      });
  }, [isLoading, isAuthenticated, offline, failed, deferred, started, signIn, giveUp]);

  useEffect(() => {
    if (isAuthenticated || offline || failed || deferred) return;
    const timer = setTimeout(() => giveUp("Timed out while signing in"), SIGN_IN_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isAuthenticated, offline, failed, deferred, giveUp]);

  useEffect(() => {
    if (isAuthenticated) markAuthReady();
  }, [isAuthenticated]);

  // Signed in after all (a slow sign-in that finished late): forget the failure, so losing the session later starts a fresh sign-in.
  if (isAuthenticated && failed) setFailed(false);

  // A deep link to a library screen (Today, a room, a screenshot) on a browser with no account yet has nothing to
  // show: send it to the welcome screen instead of an endless skeleton (docs/QA.md).
  if (deferred && !offline && LIBRARY_PATH.test(pathname)) return <Redirect href="/welcome" />;
  // While the account is still being made, only the screens that work without one show (docs/REVIEW.md M1).
  if (signingInLate && !failed && !NO_ACCOUNT_PATHS.has(pathname)) return <LoadingView label="Getting things ready…" />;
  if (isAuthenticated || offline || deferred || (signingInLate && !failed)) return <>{children}</>;
  if (failed)
    return (
      <MessageView
        title={busy ? "Shots is busy right now." : "Can't reach Shots."}
        body={
          // "Nothing you chose was sent" only where the person just chose screenshots; a returning visit chose nothing (QA-6).
          (busy ? "Try again in a few minutes." : "Check your connection, then try again.") + (Platform.OS === "web" && (pathname === "/import" || pathname === "/bring") ? " Nothing you chose was sent." : "")
        }
        actionLabel="Try again"
        onAction={() => {
          setBusy(false);
          setFailed(false);
        }}
        // The web can always fall back to the sample, which needs no server (docs/QA.md).
        secondaryLabel={Platform.OS === "web" ? "Look around with sample screenshots" : undefined}
        onSecondary={Platform.OS === "web" ? enterSampleMode : undefined}
      />
    );
  return <LoadingView label="Getting things ready…" />;
}

type SheetOptions = NonNullable<ComponentProps<typeof Stack.Screen>["options"]>;

// A solid "Back" pill in the native stack header, over a transparent bar; the header keeps it inside the safe area.
// headerTitle renders nothing (not an empty title), so the web gets no empty <h1> above the screen's own headline.
const backHeader: SheetOptions = { headerShown: true, headerTransparent: true, title: "", headerTitle: () => null, headerShadowVisible: false, // The web header has no inset of its own, so Back gets the 16px gutter there; iOS already insets it.
  headerLeft: () => (process.env.EXPO_OS === "web" ? <View style={{ paddingLeft: 16 }}><BackButton /></View> : <BackButton />) };

const devModal: SheetOptions = { presentation: "modal", headerShown: false };

export default function RootLayout() {
  // The older design's fonts (Nunito, Patrick Hand) are only for the iPhone's upgrade and design sheets; the web
  // never shows those, so it skips about 740 KB of fonts.
  useStickerFonts(Platform.OS !== "web");
  usePsstFonts();
  useRouteFocus();
  useEffect(() => {
    registerShareTarget();
    if (Platform.OS !== "web") {
      preloadSfx();
      return;
    }
    // The web loads the nine sounds a few seconds in, so on a slow connection they don't compete with the first screen's
    // own files (docs/lanes/S4.md). A sound needed sooner loads itself (play() calls preloadSfx).
    const later = setTimeout(preloadSfx, 5000);
    return () => clearTimeout(later);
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
      <WebFrame>
        {/* Inside the column, so on a wide window the banner is as wide as the app, not the browser. */}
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
      </WebFrame>
    </GestureHandlerRootView>
  );
}
