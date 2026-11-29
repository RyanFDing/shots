import { useConvexAuth, useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";
import { bringInState, failedLabel, noneAddedBy, type BringInResult } from "@/components/onboarding/format";
import { KeeperRow, SkeletonKeeperRow, type RowShot } from "@/components/reveal/KeeperRow";
import { FoundCard } from "@/components/reveal/FoundCard";
import { PsstButton, KEEPERS, text, usePalette, type KeeperId } from "@/design/psst";
import { FIXTURE_SHOT } from "@/components/reveal/demo-shots";
import { ROOM_FOR, REACTION_GAP_MS, REVEAL_ORDER, keepersDue, screenshotsIn } from "@/components/reveal/model";
import { DEMO_COUNTS, FIXTURES } from "@/lib/fixtures";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { useSync } from "@/lib/sync";
import { FailedLine } from "@/components/today/States";
import { whenLabel } from "@/lib/web-import-plan";


const unopenableLine = (n: number) => `${n} couldn't be opened in this browser.`;

// On the web, screenshots are chosen by hand (bring.web.tsx), so "take a screenshot" is not the way in.
const WEB = process.env.EXPO_OS === "web";

const FIXTURE_COUNTS = { deadlines: DEMO_COUNTS.tock, money: DEMO_COUNTS.penny, chats: DEMO_COUNTS.murmur, ideas: DEMO_COUNTS.mote, unsorted: DEMO_COUNTS.unsorted };

// Sample mode reads nothing, so there is no progress to show: back to Today.
export default function BringInRoute() {
  return SAMPLE_MODE ? <Redirect href="/today" /> : <BringIn />;
}

function BringIn() {
  const p = usePalette();
  // Dev preview: /import?demo=<0..24> drives the reveal from fixtures, only when FIXTURES is on.
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  // /import?demo=play counts 0 to 24 on its own, about 0.7s per screenshot, for the onboarding replay.
  const [played, setPlayed] = useState(0);
  const playing = FIXTURES && demo === "play";
  useEffect(() => {
    if (!playing || played >= DEMO_COUNTS.total) return;
    const timer = setTimeout(() => setPlayed((n) => n + 1), 700);
    return () => clearTimeout(timer);
  }, [playing, played]);
  const demoRead = FIXTURES && demo !== undefined ? (playing ? played : Math.min(DEMO_COUNTS.total, Math.max(0, Number(demo) || 0))) : null;
  // On the web the account is still being made when this screen first opens (bring.web.tsx), so wait for it.
  const { isAuthenticated } = useConvexAuth();
  const live = demoRead === null && isAuthenticated;
  const liveProgress = useQuery(api.sync.progress, live ? {} : "skip");
  const liveRooms = useQuery(api.rooms.list, live ? {} : "skip");
  const progress = demoRead === null ? liveProgress : { total: DEMO_COUNTS.total, read: demoRead, failed: 0, pending: DEMO_COUNTS.total - demoRead, uploaded: DEMO_COUNTS.total };
  const rooms =
    demoRead === null
      ? liveRooms
      : (Object.entries(FIXTURE_COUNTS).map(([category, count]) => ({ category, count: Math.ceil((count * demoRead) / DEMO_COUNTS.total), newest: null })) as NonNullable<typeof liveRooms>);
  // The deployment's daily reading total: when it is used up, saved screenshots wait until after the next UTC midnight.
  const globalStatus = useQuery(api.sync.globalStatus, demoRead === null ? {} : "skip");
  const retryAll = useMutation(api.extract.retryAllFailed);
  const [now] = useState(() => Date.now());
  const { syncNow } = useSync();
  const [result, setResult] = useState<BringInResult | null>(null);
  const [error, setError] = useState(false);
  const started = useRef(false);
  // Web only: picks this browser could not open (sync.web.ts), dropped from the queue.
  const unopenable = WEB ? ((result as { unopenable?: number } | null)?.unopenable ?? 0) : 0;

  const run = useCallback(() => {
    setResult(null);
    setError(false);
    syncNow().then(setResult, () => setError(true));
  }, [syncNow]);

  useEffect(() => {
    if (started.current || demoRead !== null) return;
    started.current = true;
    run();
  }, [run, demoRead]);

  const state = demoRead === null ? bringInState(result, error) : ({ kind: demoRead >= DEMO_COUNTS.total ? "done" : "working" } as const);
  const total = progress?.total ?? 0;
  const read = progress?.read ?? 0;
  const failedReads = progress?.failed ?? 0;
  // Nothing was added by this pick (web): every one was already in Shots or over the day's allowance. Decided from
  // what the server said, not from the library size.
  const noneAdded = WEB && state.kind === "done" && result !== null && noneAddedBy(result);
  const settled = state.kind === "done" && progress !== undefined && progress.pending === 0;
  // Done means at least one was read. If every one failed to be read there is nothing to meet.
  const done = settled && read > 0 && !noneAdded;
  const pausedUntil = globalStatus?.paused && progress !== undefined && progress.pending > 0 ? globalStatus.resetsAt : null;

  useEffect(() => {
    if (done) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [done]);

  const due = keepersDue(read, done);
  const [shown, setShown] = useState(0);
  const lastPop = useRef(0);
  useEffect(() => {
    if (shown >= due) return;
    const wait = shown === 0 ? 0 : Math.max(0, lastPop.current + REACTION_GAP_MS - Date.now());
    const timer = setTimeout(() => {
      lastPop.current = Date.now();
      setShown((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [shown, due]);

  const roomFor = (id: KeeperId) => rooms?.find((r) => r.category === ROOM_FOR[id]);
  const shotFor = (id: KeeperId): RowShot | null => {
    const newest = roomFor(id)?.newest;
    if (newest) return { uri: newest.imageUrl, title: newest.title, id: newest._id };
    return FIXTURES ? FIXTURE_SHOT[id] : null;
  };
  const unsorted = rooms?.find((r) => r.category === "unsorted")?.count ?? 0;
  const activeId = !done && shown > 0 ? REVEAL_ORDER[shown - 1] : null;
  const barColor = activeId ? KEEPERS[activeId].main : p.ink;
  const allShown = shown >= REVEAL_ORDER.length;

  if (state.kind === "failed") {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: p.paper }]}>
        <View style={styles.center}>
          <Text maxFontSizeMultiplier={1.67} style={[text.headline, { color: p.ink }]}>{failedLabel(state.failed)}.</Text>
          <Text style={[text.body, { color: p.ink2 }]}>Check your connection and try again. The ones already in are still here.</Text>
        </View>
        <View style={styles.footer}>
          <PsstButton kind="filled" label="Try again" onPress={run} />
          <PsstButton kind="text" label="Go to Today" onPress={() => router.replace("/today")} />
        </View>
      </SafeAreaView>
    );
  }

  if (state.kind === "done" && unopenable > 0 && result !== null && result.uploaded === 0) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: p.paper }]}>
        <View style={styles.center}>
          <Text maxFontSizeMultiplier={1.67} style={[text.headline, { color: p.ink }]}>{unopenableLine(unopenable)}</Text>
          <Text style={[text.body, { color: p.ink2 }]}>Try a screenshot saved as PNG or JPEG.</Text>
        </View>
        <View style={styles.footer}>
          <PsstButton kind="filled" label="Choose screenshots" onPress={() => router.replace("/bring")} />
          <PsstButton kind="text" label="Go to Today" onPress={() => router.replace("/today")} />
        </View>
      </SafeAreaView>
    );
  }

  const empty = settled && (total === 0 || noneAdded);
  if (empty) {
    const capped = result?.capped ? result : null;
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: p.paper }]}>
        <View style={styles.center}>
          <Text maxFontSizeMultiplier={1.67} style={[text.headline, { color: p.ink }]}>{WEB ? "No screenshots were added." : "No screenshots to read yet."}</Text>
          <Text style={[text.body, { color: p.ink2 }]}>
            {!WEB
              ? capped
                ? `Nothing was added. Shots has hit its daily limit. More after ${whenLabel(capped.resetsAt ?? now, now)}.`
                : "Take a screenshot and Shots reads it."
              : capped
                ? `Nothing was added. Choose them again after ${whenLabel(capped.resetsAt ?? now, now)}.`
                : "Nothing new to add. Anything you chose before is already in Shots."}
          </Text>
        </View>
        <View style={styles.footer}>
          {WEB ? <PsstButton kind="filled" label="Choose screenshots" onPress={() => router.replace("/bring")} /> : null}
          <PsstButton kind={WEB ? "text" : "filled"} label={WEB ? "Go to Today" : "Continue"} onPress={() => router.replace("/today")} />
        </View>
      </SafeAreaView>
    );
  }

  // Everything was uploaded but none could be read.
  if (settled && read === 0 && failedReads > 0) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: p.paper }]}>
        <View style={styles.center}>
          <Text maxFontSizeMultiplier={1.67} style={[text.headline, { color: p.ink }]}>
            {failedReads === 1 ? "1 couldn't be read." : `${failedReads} couldn't be read.`}
          </Text>
          <Text style={[text.body, { color: p.ink2 }]}>{"They're saved in Shots. You can try reading them again."}</Text>
          <FailedLine count={failedReads} onRetry={() => retryAll({})} />
        </View>
        <View style={styles.footer}>
          <PsstButton kind="text" label="Go to Today" onPress={() => router.replace("/today")} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: p.paper }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text maxFontSizeMultiplier={1.67} accessibilityRole="header" aria-level={1} style={[text.headline, { color: p.ink }]}>
          {done ? `${screenshotsIn(read)} in.\nMeet your keepers.` : pausedUntil !== null ? "Shots has read all it can for today." : "Reading your screenshots."}
        </Text>
        {done ? null : (
          <>
            <Text style={[text.body, { color: p.ink2, marginTop: 8 }]}>
              {pausedUntil !== null ? `Yours are saved and will be read after ${whenLabel(pausedUntil, now)}. ${read} of ${total} read so far.` : progress ? `${read} of ${total} read.` : " "}
            </Text>
            <View style={[styles.track, { backgroundColor: p.fill2 }]}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: barColor, width: `${total > 0 ? Math.round((read / total) * 100) : 0}%` }} />
            </View>
          </>
        )}
        {done && allShown && FIXTURES ? (
          <View style={{ marginTop: 20 }}>
            <FoundCard />
          </View>
        ) : null}
        <View style={{ marginTop: done ? 20 : 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.hair }}>
          {REVEAL_ORDER.map((id, i) =>
            i < shown ? (
              <KeeperRow key={id} id={id} count={roomFor(id)?.count ?? null} done={done} active={activeId === id} shot={shotFor(id)} />
            ) : (
              <SkeletonKeeperRow key={id} />
            ),
          )}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {done && failedReads > 0 ? <FailedLine count={failedReads} onRetry={() => retryAll({})} /> : null}
        {done && unopenable > 0 ? <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{unopenableLine(unopenable)}</Text> : null}
        {done && result?.capped ? (
          <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
            {`${result.capped} weren't added. That's all for today. More after ${whenLabel(result.resetsAt ?? now, now)}.`}
          </Text>
        ) : null}
        <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
          {done
            ? unsorted > 0
              ? unsorted === 1 ? "1 didn't fit a room. It's in Unsorted, and you decide where it goes." : `${unsorted} didn't fit a room. They're in Unsorted, and you decide where they go.`
              : "You can meet the keepers again in Rooms."
            : WEB
              ? "You can go to Today while they read. Keep this page open until they're all uploaded. Reading carries on after."
              : "You can go to Today while they read. No notification is sent when it finishes."}
        </Text>
        <PsstButton kind="filled"
          // Straight to the result: "Meet your keepers" already showed the counts the keepers card repeats (PSYCH-AUDIT-FINAL m6).
          label={done ? (process.env.EXPO_OS === "web" ? "See what's due" : "See your keepers card") : "Skip to Today"}
          // The iPhone keeps its keepers card after reading; the web goes straight to Today.
          onPress={() => router.replace(done && demoRead !== null ? "/keepers-card?demo=1" : done && process.env.EXPO_OS !== "web" ? "/keepers-card" : "/today")}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { padding: 16, paddingTop: 24 },
  track: { height: 4, borderRadius: 2, marginTop: 14 },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
});
