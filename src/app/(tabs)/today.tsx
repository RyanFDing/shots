import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { SymbolView } from "expo-symbols";
import { AccessibilityInfo, Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ActCards, useActCount, useHasActs } from "@/components/act/ActCards";
import { ReminderRows, RememberCard } from "@/components/today/Extras";
import { FocusCard, Headline } from "@/components/today/FocusCard";
import { HandfulRows } from "@/components/today/HandfulRows";
import { PsstButton, space, text, usePalette } from "@/design/psst";
import { DEMO_FLYER, DEMO_SHOTS, FIXTURES } from "@/lib/fixtures";
import { FiledToast, useFiledToast } from "@/components/today/FiledToast";
import { actionsFor, buildItems, buildScreen, captionFor, extraReminders, toItem, type Item } from "@/components/today/model";
import { TodoSection } from "@/components/today/TodoSection";
import { previewToday, previewTodos } from "@/components/today/preview";
import { Rise } from "@/components/today/Rise";
import { DoneView, EmptyView, FailedLine, LoadingView, NativeEmptyActions, ReadingView } from "@/components/today/States";
import { rememberCard } from "@/components/today/refocus";
import { sameMemory, withSkipped } from "@/components/today/focus";
import { useFocusMemory } from "@/components/today/focusMemory";
import { useWindUp } from "@/components/tabs/WindUp";
import { useOffline } from "@/lib/offline";
import { cancelDismissed } from "@/lib/reminders";
import { runSync } from "@/lib/sync";
import { WayBack } from "@/components/today/WayBack";
import { todayBudget } from "@/components/today/budget";
import { useSafeMutation, useSafeQuery } from "@/lib/useSafeQuery";

// The web has no Screenshots album: people choose screenshots themselves (bring.web.tsx).
const WEB = process.env.EXPO_OS === "web";

// Fixtures fill a keeper line only when the card has none and FIXTURES is on.
const fixtureLine = FIXTURES
  ? (title: string) => [...DEMO_SHOTS, DEMO_FLYER].find((s) => s.title.toLowerCase() === title.toLowerCase())?.keeperLine ?? null
  : undefined;

const asId = (id: string) => id as Id<"screenshots">;

function Header() {
  const p = usePalette();
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setSolid, () => undefined);
  }, []);
  const glass = !solid && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  const icon = (
    <SymbolView
      name="gearshape"
      size={20}
      tintColor={p.ink}
      fallback={
        <Svg aria-hidden width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round">
          <Path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
          <Circle cx={16} cy={8} r={2.4} />
          <Circle cx={8} cy={16} r={2.4} />
        </Svg>
      }
    />
  );
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      onPress={() => router.push("/settings")}
      style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
    >
      {icon}
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <Text allowFontScaling={false} style={[text.headline, { fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: p.ink }]}>
        shots.
      </Text>
      {glass ? (
        <GlassView isInteractive style={{ width: 40, height: 40, borderRadius: 20 }}>
          {button}
        </GlassView>
      ) : (
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.fill }}>{button}</View>
      )}
    </View>
  );
}

// Room names as Today shows them, to the room page they open.
const WEEK_ROOM: Record<string, string> = { Deadlines: "deadlines", Chats: "chats", Money: "money", Ideas: "ideas" };

export default function Today() {
  const p = usePalette();
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const tz = new Date().getTimezoneOffset();
  const offline = useOffline();
  const live = useSafeQuery(api.today.get, { tzOffsetMinutes: tz }, undefined);
  const emptyAccount = FIXTURES && !!live && live.reading.total === 0 && live.justIn.length + live.missed.length + live.handful.length === 0 && !live.thin;
  const prefill = FIXTURES && live === undefined;
  const demo = (FIXTURES && preview) || offline || emptyAccount || prefill ? previewToday(preview ?? "td-2", tz) : null;
  const today = demo ? demo.data : live;
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const now = demo ? demo.now : clock;
  const done = useSafeMutation(api.shots.done);
  const keep = useSafeMutation(api.shots.keep);
  const remove = useSafeMutation(api.shots.remove);
  const retryAll = useSafeMutation(api.extract.retryAllFailed);
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const windUp = useWindUp(runSync, () => setFailed(true));
  const [removed, setRemoved] = useState(false);
  const hasActs = useHasActs();
  // Set when an abandoned library was cleared after 30 days (convex/retention.ts), so an empty Today can say why.
  const me = useSafeQuery(api.users.me, WEB ? {} : "skip", null);
  const todos = useSafeQuery(api.todos.list, {}, undefined);
  const hasCards = hasActs || (todos?.length ?? 0) > 0;
  const [focusMemory, saveFocus] = useFocusMemory();
  const { screen, memory } = buildScreen(focusMemory === undefined ? undefined : today, skipped, fixtureLine, focusMemory ?? null);
  const filedItem = useFiledToast(demo || !today ? null : buildItems(today, fixtureLine));
  useEffect(() => {
    if (!demo && memory && !sameMemory(memory, focusMemory)) saveFocus(memory);
  }, [demo, memory, focusMemory, saveFocus]);
  const rendered = screen.kind === "focus" ? [screen.focus, ...screen.rows] : screen.kind === "reading" || screen.kind === "done" ? screen.rows : [];
  // Drafts about a screenshot already on Today are hidden, and not counted toward the three (REVIEW-NATIVE pass 2 M1).
  const onToday = rendered.map((i) => i.id);
  const actCount = useActCount(onToday);
  const reminderRows = today ? extraReminders(today, rendered) : [];
  const resurfaced = today?.resurfaced && !skipped.has(today.resurfaced._id) ? toItem(today.resurfaced, "thin", fixtureLine) : null;

  const checkForNew = windUp.refresh;

  const run = async (work: () => Promise<unknown>) => {
    setFailed(false);
    setRemoved(false);
    if (demo) return;
    try {
      await work();
    } catch {
      setFailed(true);
    }
  };
  const skip = (item: Item) => {
    rememberCard();
    setSkipped((s) => new Set(s).add(item.id));
    if (!demo && today) saveFocus(withSkipped(focusMemory, today.day, item.id));
  };
  const open = (item: Item) => router.push(`/shot/${item.id}`);
  const remind = (item: Item) => router.push(`/remind/${item.id}` as never);
  const act = (item: Item, kind: ReturnType<typeof actionsFor>["primaryKind"] | ReturnType<typeof actionsFor>["secondaryKind"]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (kind === "remind") return remind(item);
    if (kind === "see") return open(item);
    if (kind === "skip") return skip(item);
    // The sample saves nothing, so "done" just takes the card off this Today, the way a real one would leave it.
    if (demo) return skip(item);
    if (kind === "keep") return run(() => keep({ id: asId(item.id) }).then(cancelDismissed));
    return run(() => done({ id: asId(item.id) }).then(cancelDismissed));
  };
  const confirmRemove = (item: Item, title: string) => {
    rememberCard();
    // Alert.alert does nothing on the web (react-native-web), so the web asks with the browser's own confirm.
    if (WEB) {
      // A sample deletes nothing, so it only hides the card from this Today and says so.
      if (demo) return window.confirm("This is a sample, so nothing is deleted. Hide it from Today?") ? skip(item) : undefined;
      if (!window.confirm("Delete from Shots? This takes it out of Rooms, Ask and Today, and deletes it from our server. Calendar events you already added stay. Your original file stays where it is.")) return;
      return run(async () => {
        await cancelDismissed(await remove({ id: asId(item.id) }));
        setRemoved(true);
      });
    }
    Alert.alert(title, "This takes it out of Rooms, Ask and reminders. Your original screenshot stays in Photos.", [
      { text: "Keep it", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          run(async () => {
            await cancelDismissed(await remove({ id: asId(item.id) }));
            setRemoved(true);
          }),
      },
    ]);
  };
  const menu = (item: Item) =>
    Alert.alert(item.title, undefined, [
      item.actions.primary === "remind" ? { text: WEB ? "Add to Calendar" : "Remind me", onPress: () => remind(item) } : { text: "Not now", onPress: () => skip(item) },
      { text: "Delete from Shots", style: "destructive" as const, onPress: () => confirmRemove(item, "Delete from Shots?") },
      { text: "Cancel", style: "cancel" as const },
    ]);

  const handful = rendered.filter((i) => screen.kind !== "focus" || i !== screen.focus);
  // When each one is due, for the three-item cap (budget.ts). A date without a time counts to the end of that day.
  const dueOf = (i: Item) => (i.date ? new Date(i.date.when.length === 10 ? `${i.date.when}T23:59` : i.date.when).getTime() : null);
  const slot = (i: Item) => ({ item: i, due: dueOf(i), room: i.roomName });
  const budget = todayBudget({ hero: screen.kind === "focus" ? slot(screen.focus) : null, acts: actCount, rows: handful.map(slot), now });
  const rows = budget.rows.map((r) => r.item);
  const rowTitle = screen.kind === "focus" || screen.kind === "reading" ? "Also today" : undefined;
  const footer =
    screen.kind === "done" ? (
      <View style={{ gap: 8 }}>
        {WEB ? <PsstButton kind="filled" label="Bring in screenshots" onPress={() => router.push("/bring")} /> : null}
        <PsstButton kind={WEB ? "outline" : "filled"} label="Browse your rooms" onPress={() => router.navigate("/rooms")} />
      </View>
    ) : screen.kind === "empty" ? (
      <View style={{ gap: 12 }}>
        <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
          {WEB && me?.libraryClearedAt ? "Your screenshots were cleared because Shots wasn't opened for a while. " : ""}
          {WEB ? "Screenshots go to our server and an AI model to be read. Delete everything anytime in Settings." : "We only read your Screenshots album. Your other photos stay on your phone. Delete everything anytime in Settings."}
        </Text>
        {WEB ? <PsstButton kind="filled" label="Bring in screenshots" onPress={() => router.push("/bring")} /> : <NativeEmptyActions onCheck={checkForNew} />}
      </View>
    ) : null;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView
        refreshControl={windUp.control}
        contentContainerStyle={{ flexGrow: 1, padding: space.l, gap: space.section, justifyContent: footer ? "space-between" : "flex-start" }}>
        <View style={{ gap: space.section }}>
          <View style={{ gap: space.l }}>
          <Header />
          {windUp.banner}
          {screen.kind === "loading" ? <LoadingView /> : null}
          {screen.kind === "reading" ? (
            <Pressable accessibilityRole="button" accessibilityHint="Shows reading progress" onPress={() => router.push("/import")}>
              <ReadingView pending={screen.pending} />
            </Pressable>
          ) : null}
          {screen.kind === "empty" && !hasCards ? <EmptyView /> : null}
          {screen.kind === "focus" ? (
            <Rise key={screen.focus.id}>
              <View style={{ gap: space.s, marginBottom: space.l }}>
                <Headline item={screen.focus} now={now} tz={tz} />
                <Text style={[text.caption, { color: p.ink2 }]}>{captionFor(screen, 1 + budget.acts + budget.rows.length)}</Text>
              </View>
              <FocusCard
                item={screen.focus}
                now={now}
                tz={tz}
                onOpen={() => open(screen.focus)}
                onPrimary={() => act(screen.focus, actionsFor(screen.focus, now, tz).primaryKind)}
                onSecondary={() => act(screen.focus, actionsFor(screen.focus, now, tz).secondaryKind)}
                // On the web "Wrong? Fix it" opens the screenshot, where it can be moved to another room or removed.
                onRemoveReading={() => (WEB ? open(screen.focus) : confirmRemove(screen.focus, "Remove this reading?"))}
              />
            </Rise>
          ) : null}
          {screen.kind === "done" ? <DoneView nothing={rendered.length === 0 && !hasCards} /> : null}
          {/* After the first result, not above it: the link is worth keeping once there's something to keep (PSYCH-AUDIT-FINAL M5). */}
          <WayBack />
          </View>
          {budget.dueSoon > 0 ? <Text style={[text.bodyBold, { color: p.ink }]}>{`${budget.dueSoon} due soon. Showing the first 3.`}</Text> : null}
          <HandfulRows rows={rows} now={now} tz={tz} title={rowTitle} onOpen={open} onRemove={(i) => confirmRemove(i, "Delete from Shots?")} onPrimary={(i) => act(i, i.actions.primary)} onSkip={skip} onMenu={menu} />
          <ActCards limit={budget.acts} hide={onToday} />
          {budget.week.count > 0 ? (
            // One room: open it. More than one: the Rooms list, where each shows its count.
            <Pressable accessibilityRole="link" onPress={() => router.navigate((budget.week.rooms.length === 1 && WEEK_ROOM[budget.week.rooms[0]!] ? `/room/${WEEK_ROOM[budget.week.rooms[0]!]}` : "/rooms") as never)} style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}>
              <Text style={[text.bodyBold, { color: p.ink }]}>{`${budget.week.count} more due this week · ${budget.week.rooms.join(", ")}`}
                <Text aria-hidden>{" →"}</Text>
              </Text>
            </Pressable>
          ) : budget.otherHidden > 0 ? (
            <Pressable accessibilityRole="link" onPress={() => router.navigate("/rooms")} style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}>
              <Text style={[text.bodyBold, { color: p.ink2 }]}>{`${budget.otherHidden} more waiting in your rooms`}
                <Text aria-hidden>{" →"}</Text>
              </Text>
            </Pressable>
          ) : null}
          <ReminderRows rows={reminderRows} now={now} tz={tz} onOpen={(id) => router.push(`/shot/${id}`)} />
          {resurfaced ? (
            <RememberCard item={resurfaced} onOpen={() => open(resurfaced)} onKeep={() => act(resurfaced, "keep")} onDelete={() => confirmRemove(resurfaced, "Delete from Shots?")} />
          ) : null}
          <TodoSection day={today?.day} shown={rendered.map((i) => i.id)} demo={FIXTURES && preview ? previewTodos(preview) : null} />
          {removed ? <Text accessibilityLiveRegion="polite" style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{WEB ? "Reading removed from Shots. Your original screenshot stays on your device." : "Reading removed from Shots. Your original screenshot stays in Photos."}</Text> : null}
          {!FIXTURES && failed ? <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{"That didn't work. Try again in a moment."}</Text> : null}
          {!FIXTURES && today && today.reading.failed > 0 ? <FailedLine count={today.reading.failed} onRetry={() => retryAll({})} /> : null}
        </View>
        {footer}
      </ScrollView>
      <FiledToast item={filedItem} />
    </SafeAreaView>
  );
}
