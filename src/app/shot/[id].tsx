import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Image } from "expo-image";
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { lineFor, type Room } from "@/components/tabs/helpers";
import { ZoomViewer } from "@/components/tabs/ZoomViewer";
import { dateLabel, daysFromToday, defaultReminder, isBillWhat, isRecordWhat, monthDay, reminderLabel } from "@/components/rooms/format";
import { calendarCaption } from "@/components/today/model";
import { KeeperFace, KeeperLine, PsstButton, radius, Skeleton, SoftCard, space, text, useKeeperColors, usePalette, keeperForRoom, type KeeperId } from "@/design/psst";
import { useBigLayout } from "@/lib/bigText";
import { FIXTURES } from "@/lib/fixtures";
import { demoNow } from "@/components/remind/plan";
import { filedWhen } from "@/components/rooms/filed";
import { isConvexId } from "@/components/remind/ids";
import { whenLabel } from "@/lib/web-import-plan";
import { shareScreenshot } from "@/lib/share";
import { demoById, isDemoId, useDemoFallback, type DemoRow } from "@/components/rooms/demo";
import { useSafeMutation, useSafeQuery } from "@/lib/useSafeQuery";
import { UndoToast } from "@/components/rooms/UndoToast";
import { MoveSheet } from "@/components/rooms/MoveSheet";
import { ROOM_LABEL } from "@/components/rooms/RoomsParts";
import { AlbumPickSheet } from "@/components/albums/AlbumPickSheet";
import { cancelDismissed, useReminderActions } from "@/lib/reminders";

const UNDO_MS = 5000;

// The same shape as shots.detail, built from the demo world. Only a dev-tools build with an empty library reaches it.
function demoDetail(r: DemoRow) {
  return {
    _id: r.id as Id<"screenshots">,
    status: "ready" as const,
    title: r.title,
    summary: r.summary,
    // The reason as read ("useful detail"), shown after the room: "Chats · Useful detail."
    reason: r.reason,
    amount: null,
    category: r.category,
    userMoved: false,
    lineKey: null,
    imageUrl: r.imageUrl,
    importance: 1,
    takenAt: r.takenAt,
    error: null,
    dates: r.dates.map((d) => ({ ...d, reminder: null })),
  };
}
type Phase = "idle" | "pending" | "done";

// On the web nothing can remind the person but their own calendar (docs/SPEC.md, slice 3).
const WEB = process.env.EXPO_OS === "web";

// The screenshot first, at the full column width, tap to zoom. Its height is held to 36% of the window on a phone and
// 280px in the desktop column, so a tall phone capture shows its top part, never stretched; a tap shows all of it.
function ShotImage({ uri, title, onOpen }: { uri: string | null; title: string; onOpen: () => void }) {
  const p = usePalette();
  const { height: windowH, width: windowW } = useWindowDimensions();
  const [colW, setColW] = useState(0);
  const [ratio, setRatio] = useState(0.5);
  const maxH = windowW > 600 ? 280 : windowH * 0.36;
  const h = colW > 0 ? Math.min(colW / ratio, maxH) : maxH;
  // Full column width, cropped from the top: a phone capture's top (the app, the headline) is what tells you what it is.
  const w = colW || h * ratio;
  return (
    <Pressable accessibilityRole={process.env.EXPO_OS === "web" ? "button" : "imagebutton"} accessibilityLabel={`Open full size: ${title}`} disabled={!uri} onPress={onOpen} onLayout={(e) => setColW(e.nativeEvent.layout.width)} style={{ alignItems: "center" }}>
      <View style={{ width: w, height: h, borderRadius: radius.md, borderWidth: 1, borderColor: p.hair, backgroundColor: p.fill, overflow: "hidden" }}>
        {uri ? (
          <Image
            source={{ uri }}
            accessibilityLabel={title}
            contentFit="cover"
            // Just below a phone screenshot's status bar, so the crop opens on its content (CRITIC.md desktop pass 5).
            // A laptop's 280px window opens below the source app's nav bar too, on the screenshot's headline (CRITIC.md desktop pass 2).
            contentPosition={{ top: process.env.EXPO_OS === "web" && windowW > 600 ? "16%" : "6%" }}
            style={{ flex: 1 }}
            onLoad={(e) => {
              const { width, height } = e.source;
              if (width > 0 && height > 0) setRatio(width / height);
            }}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

// When the screenshot was saved, on the sample clock for a sample one, and that the picture opens in full.
function SavedLine({ takenAt, demo, unknown }: { takenAt: number; demo: boolean; unknown?: boolean }) {
  const p = usePalette();
  const [now] = useState(() => (demo ? demoNow(new Date().getTimezoneOffset()) : Date.now()));
  // "Click" with a mouse or trackpad, "Tap" on a touch screen.
  const [verb] = useState(() => (typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches ? "Click" : "Tap"));
  return <Text style={[text.caption, { color: p.ink2 }]}>{`${unknown ? "Brought in" : "Saved"} ${filedWhen(takenAt, now, new Date().getTimezoneOffset())} · ${verb} to see it all`}</Text>;
}

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const shotId = id as Id<"screenshots">;
  const p = usePalette();
  const insets = useSafeAreaInsets();
  // Also with big browser text (A11Y): the sticky footer would take about half the screen.
  const bigText = useBigLayout();
  const short = useWindowDimensions().height < 560 || bigText;
  const demoOn = useDemoFallback();
  const demoRow = demoOn && isDemoId(id) ? demoById(id) : null;
  const isDemo = demoOn && isDemoId(id);
  // An edited or cut-off link isn't an id at all: show "can't find it" instead of a failed query (docs/REVIEW-3.md L6).
  const validId = isConvexId(id);
  const realShot = useSafeQuery(api.shots.detail, isDemo || !validId ? "skip" : { id: shotId }, null);
  const shot = isDemo ? (demoRow ? demoDetail(demoRow) : null) : validId ? realShot : null;
  const markOpened = useSafeMutation(api.shots.markOpened);
  const markDone = useSafeMutation(api.shots.done);
  const move = useSafeMutation(api.shots.move);
  const removeShot = useSafeMutation(api.shots.remove);
  const retry = useSafeMutation(api.extract.retry);
  const reminders = useReminderActions();
  const [moveOpen, setMoveOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [albumsOpen, setAlbumsOpen] = useState(false);
  const albums = useSafeQuery(api.albums.forShot, isDemo ? "skip" : { screenshotId: shotId }, undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  // Under "Filed in", where the person is looking after a Move, not below the fold (QA-4 #2).
  const [moveNote, setMoveNote] = useState<string | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const found = shot !== undefined && shot !== null;

  useEffect(() => {
    if (found && !isDemo) markOpened({ id: shotId }).catch(() => undefined);
  }, [found, isDemo, shotId, markOpened]);

  const setPhaseBoth = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  // There is no undo mutation, so Done waits UNDO_MS before it is written. Leaving the screen writes it at once.
  const commitDone = useCallback(async () => {
    if (phaseRef.current !== "pending") return;
    if (timer.current) clearTimeout(timer.current);
    phaseRef.current = "done";
    setPhase("done");
    if (isDemo) return;
    await markDone({ id: shotId }).then(cancelDismissed, () => {
      phaseRef.current = "idle";
      setPhase("idle");
      setError("That didn't save. Try again in a moment.");
    });
  }, [markDone, isDemo, shotId]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (phaseRef.current === "pending" && !isDemo) markDone({ id: shotId }).then(cancelDismissed, () => undefined);
    },
    [markDone, isDemo, shotId],
  );

  const top = Platform.OS === "ios" ? 8 : 64;

  if (shot === undefined)
    return (
      <View style={{ flex: 1, backgroundColor: p.paper }}>
        <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, paddingTop: top, gap: 16 }}>
          <Skeleton w="100%" h={260} style={{ borderRadius: 16 }} />
          <Skeleton w={120} h={14} />
          <Skeleton w="90%" h={28} />
          <Skeleton w="100%" h={44} />
        </ScrollView>
      </View>
    );

  if (shot === null)
    return (
      <View style={{ flex: 1, backgroundColor: p.paper }}>
        <View style={{ flex: 1, padding: 16, justifyContent: "center", gap: 12 }}>
          <Text maxFontSizeMultiplier={1.84} accessibilityRole="header" aria-level={1} style={[text.headlineCard, { color: p.ink }]}>{"I can't find that screenshot."}</Text>
          {/* Most often the library is in another browser or on another device, not deleted (PSYCH-AUDIT-FINAL M4). */}
          <Text style={[text.lead, { color: p.ink2 }]}>{WEB ? "It may be in Shots on another device or browser, or it was deleted." : "It may have been deleted."}</Text>
          {WEB ? <PsstButton kind="outline" label="Paste my link" onPress={() => router.push("/recover")} /> : null}
          <PsstButton kind="filled" label="Back to Today" onPress={() => router.replace("/today")} />
        </View>
      </View>
    );

  const category = (shot.category ?? "unsorted") as Room;
  const isRoom = category !== "unsorted";
  const keeper: KeeperId = isRoom ? keeperForRoom(category) : "mote";
  const roomLabel = ROOM_LABEL[category as keyof typeof ROOM_LABEL] ?? "Unsorted";
  const line = demoRow ? demoRow.keeperLine : lineFor(shot.lineKey);
  const dates = shot.dates.filter((d) => d.confident);
  const withReminder = dates.find((d) => d.reminder?.state === "scheduled");
  // A sample screenshot runs on the sample clock (Sun, Nov 15), like Rooms and the remind sheet.
  const clock = isDemo ? new Date(demoNow(new Date().getTimezoneOffset())) : undefined;
  // The soonest date from today on, the way Today and the remind sheet pick it (docs/REVIEW-3.md M4), else the first.
  const ahead = dates.filter((d) => (daysFromToday(d.when, clock) ?? -1) >= 0).sort((a, b) => a.when.localeCompare(b.when));
  const primary = withReminder ?? ahead[0] ?? dates[0] ?? null;
  const suggestion = primary && !withReminder ? defaultReminder(primary.when, clock) : null;
  const reminderRow = withReminder?.reminder
    ? reminderLabel(withReminder.reminder.dueAt, withReminder.when)
    : dates.some((d) => d.reminder?.state === "sent")
      ? "Sent"
      : "Off";
  const finished = phase !== "idle";
  // A bill has a date it is due by. A receipt or a refund in Money has a date too, but nothing is due.
  const isBill = category === "money" && !!primary && isBillWhat(primary.what);
  // On the web the button makes a calendar event: only for a date still ahead that isn't a record (a receipt, a refund).
  const calendarable = !!primary && !isRecordWhat(primary.what) && (daysFromToday(primary.when, clock) ?? -1) >= 0;
  const keeperText = finished
    ? // A sample isn't saved anywhere, so it can't leave Today or the rooms; say so instead of "off your list".
      isDemo
      ? "This is a sample, so it's marked done in this demo only. Nothing is saved."
      : doneLine(keeper, primary?.when)
    : isBill
      ? // The amount and the due date are right above, so the keeper line does not repeat them.
        "I'll keep this one in view until it's due."
      : (line ?? "");

  const retryNode =
    shot.status === "failed" ? (
      <SoftCard style={{ gap: 8 }}>
        <Text style={[text.bodyBold, { color: p.ink }]}>{"Couldn't read this one."}</Text>
        <Text style={[text.body, { color: p.ink2 }]}>{process.env.EXPO_OS === "web" ? "Your original is untouched." : "Your screenshot is still on your phone."}</Text>
        <PsstButton kind="outline" label="Try reading it again" onPress={() =>
            isDemo
              ? undefined
              : retry({ screenshotId: shotId })
                  .then((r) => r?.limited && setError(`That's all the retries for today. Try again after ${whenLabel(r.resetsAt ?? Date.now(), Date.now())}.`))
                  .catch(() => setError("That didn't work. Try again in a moment."))
          } />
      </SoftCard>
    ) : shot.status !== "ready" ? (
      <SoftCard>
        <Text style={[text.bodyBold, { color: p.ink }]}>Reading this one.</Text>
        <Text style={[text.body, { color: p.ink2 }]}>It will fill in here in a moment.</Text>
      </SoftCard>
    ) : null;

  // The actions: a sticky footer, except on a short window (a phone at 200% zoom), where it would leave little room for
  // the screenshot and its facts, so it scrolls with them (docs/A11Y-2.md M8).
  const footerNode = shot.status === "ready" ? (
        <View style={{ paddingHorizontal: space.l, paddingBottom: Math.max(insets.bottom, space.m), paddingTop: space.s, gap: space.s, backgroundColor: p.paper, borderTopWidth: 1, borderTopColor: p.hair }}>
          {finished ? (
            <>
              <UndoToast
                message={`Marked done. ${withReminder ? "Reminder off. " : ""}Kept in ${roomLabel}.`}
                onUndo={
                  phase === "pending"
                    ? () => {
                        if (timer.current) clearTimeout(timer.current);
                        setPhaseBoth("idle");
                        // Undo is gone; on the web keyboard focus goes back to "Mark as done", which is back (lane S3).
                        if (WEB) requestAnimationFrame(() => (document.querySelector('[aria-label="Mark as done"]') as HTMLElement | null)?.focus());
                      }
                    : undefined
                }
              />
              <PsstButton kind="filled"
                label={`Back to ${roomLabel}`}
                onPress={async () => {
                  await commitDone();
                  // Opened cold (a calendar link, a refresh) there is nothing to go back to.
                  if (router.canGoBack()) router.back();
                  else router.replace(`/room/${category}` as never);
                }}
              />
            </>
          ) : withReminder ? (
            <>
              <PsstButton kind="filled" keeper={keeper} label="Mark as done" onPress={() => beginDone()} />
              <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>Marks it done. You can undo right after.</Text>
            </>
          ) : (
            <>
              <PsstButton kind="filled"
                keeper={keeper}
                label={
                  WEB
                    ? calendarable
                      ? isBill
                        ? "Add due date to Calendar"
                        : "Add to Calendar"
                      : primary
                        ? isRecordWhat(primary.what)
                          ? "Nothing to add"
                          : "Date has passed"
                        : "No date to add"
                    : primary
                      ? suggestion
                        ? `Remind me ${suggestion.short}`
                        : "Remind me"
                      : "Choose a reminder time"
                }
                // A past date or a record has no reminder to set (the iPhone sheet would only say so). Not `suggestion`:
                // that is null from 9 AM the day before, while the sheet still schedules one for a date later today.
                disabled={!calendarable}
                onPress={() => {
                  // The reminder sheet explains the notification, asks for permission when it is still undecided,
                  // and says so plainly when notifications are off. Today's "Remind me" opens the same sheet.
                  if (primary) router.push(`/remind/${id}` as never);
                }}
              />
              {WEB && isBill ? <PsstButton kind="text" label="See the whole bill" onPress={() => setZoomOpen(true)} /> : null}
              <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
                {WEB && primary && !calendarable
                  ? isRecordWhat(primary.what)
                    ? "This is a record, so there's nothing to add to your calendar."
                    : "That date has passed, so there's nothing to add to your calendar."
                  : WEB && primary
                  ? suggestion
                    ? calendarCaption({ time: suggestion.short, sameDay: false, closes: /clos/i.test(primary.what), money: isBill })
                    : category === "money"
                      ? "Shots never pays or moves money."
                      : "The event goes on the real date."
                  : suggestion
                    ? `One reminder, ${suggestion.long}. Change it or turn it off later.`
                    : primary
                      ? calendarable
                        ? "One reminder. Change it or turn it off later."
                        : "This screenshot has no upcoming date, so there is nothing to remind you about."
                      : "No date found on this one, so there is nothing to remind you about yet."}
              </Text>
            </>
          )}
          {error ? <Text style={[text.caption, { color: p.danger, textAlign: "center" }]}>{error}</Text> : null}
        </View>
      ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.l, paddingTop: top, paddingBottom: space.xxl, gap: space.l }}>
        <View style={{ gap: space.xs }}>
          <ShotImage uri={shot.imageUrl} title={shot.title || "Screenshot"} onOpen={() => setZoomOpen(true)} />
          {shot.imageUrl ? (
            <SavedLine takenAt={shot.takenAt} demo={isDemo} unknown={"takenAtUnknown" in shot ? shot.takenAtUnknown : false} />
          ) : null}
        </View>

        {retryNode}

        {shot.status === "ready" ? (
          <>
            <View style={{ gap: space.s }}>
              <Text maxFontSizeMultiplier={1.84} accessibilityRole="header" aria-level={1} style={[text.headline, { color: p.ink }]}>
                {shot.title || "Screenshot"}
              </Text>
              {shot.summary ? <Text style={[text.body, { color: p.ink }]}>{shot.summary}</Text> : null}
              {shot.amount ? <AmountText keeper={keeper} amount={shot.amount} /> : null}
            </View>

            {dates.length > 0 ? (
              <View>
                {dates.map((d) => (
                  <Row key={d.when + d.what} label={d.what} value={dateLabel(d.when)} />
                ))}
              </View>
            ) : null}

            <View>
              <Row
                label="Filed in"
                value={`${roomLabel}${shot.userMoved ? " · Moved by you." : shot.reason ? ` · ${`${shot.reason.charAt(0).toUpperCase()}${shot.reason.slice(1)}`.replace(/\.?$/, ".")}` : ""}`}
                action="Move"
                onAction={() => setMoveOpen(true)}
              />
              {/* Always mounted on the web (a live region must exist before its text); on iPhone only when there is a note. */}
              {WEB || moveNote ? (
                <Text accessibilityLiveRegion="polite" style={[text.caption, { color: p.ink2 }]}>
                  {moveNote ?? ""}
                </Text>
              ) : null}
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: space.m }}>
              <KeeperFace id={keeper} size={32} />
              <View style={{ flex: 1 }}>
                <KeeperLine id={keeper}>{keeperText}</KeeperLine>
              </View>
            </View>

            <View>
              {WEB ? null : (
              <Row
                label="Reminder"
                value={reminderRow}
                action={withReminder?.reminder ? "Turn off" : undefined}
                onAction={() => {
                  const id = withReminder?.reminder?.id;
                  if (id && !isDemo) reminders.cancel(id).catch(() => setError("That didn't save. Try again in a moment."));
                }}
              />
              )}
              {!isDemo && albums ? (
                <Row
                  label="Albums"
                  value={albums.filter((a) => a.inAlbum).map((a) => a.name).join(", ") || "Not in an album"}
                  action={albums.some((a) => a.inAlbum) ? "Change" : "Add"}
                  onAction={() => setAlbumsOpen(true)}
                />
              ) : null}
            </View>
            {shot.userMoved ? <Text style={[text.caption, { color: p.ink2 }]}>You moved it, so it stays where you put it.</Text> : null}

            <View style={{ gap: space.xs }}>
              {shot.title || shot.summary ? (
                <PsstButton
                  kind="text"
                  label="Share this screenshot"
                  onPress={() => {
                    setError(null);
                    setShareNote(null);
                    shareScreenshot({ uri: isDemo ? shot.imageUrl : null, title: shot.title, message: shot.summary })
                      .then((r) => r === "copied" && setShareNote("Copied the title and summary."))
                      .catch(() =>
                        WEB && typeof navigator !== "undefined" && typeof navigator.share !== "function"
                          ? setShareNote("Sharing isn't available in this browser.")
                          : setError("That didn't work. Try again in a moment."),
                      );
                  }}
                />
              ) : null}
              {/* Always mounted, so a screen reader hears the note when its text arrives (docs/A11Y-2.md M3). */}
              {WEB || shareNote ? (
                <Text accessibilityLiveRegion="polite" style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
                  {shareNote ?? ""}
                </Text>
              ) : null}
            </View>
            {!finished ? <PsstButton kind="text" label="Mark as done" onPress={() => beginDone()} /> : null}
            {/* One screenshot out of Shots, from its own page (docs/REVIEW-3.md H2). The web confirms with the browser's dialog. */}
            {WEB ? (
              <PsstButton
                kind="text"
                label="Remove from Shots"
                onPress={() => {
                  // A sample deletes nothing, so it says so without first asking about our server (QA-5 #10).
                  if (isDemo) return setShareNote("This is a sample, so nothing was removed.");
                  if (!window.confirm("Delete from Shots? This takes it out of Rooms, Ask and Today, and deletes it from our server. Calendar events you already added stay. Your original file stays where it is.")) return;
                  setError(null);
                  removeShot({ id: shotId })
                    .then(() => (router.canGoBack() ? router.back() : router.replace("/today")))
                    .catch(() => setError("That didn't work. Try again in a moment."));
                }}
              />
            ) : null}
            {FIXTURES && withReminder && !isDemo ? (
              <PsstButton kind="text" label="Fire reminder now (dev)" onPress={() => reminders.fireNow(shotId).catch(() => setError("That didn't work. Try again in a moment."))} />
            ) : null}
          </>
        ) : null}
        {short ? footerNode : null}
      </ScrollView>

      {short ? null : footerNode}

      <MoveSheet
        visible={moveOpen}
        current={category}
        onClose={() => setMoveOpen(false)}
        onMove={(room) => {
          setMoveOpen(false);
          if (isDemo) return setMoveNote("This is a sample, so it stays put.");
          move({ id: shotId, category: room }).catch(() => setError("That didn't save. Try again in a moment."));
        }}
      />
      {!isDemo ? <AlbumPickSheet visible={albumsOpen} screenshotId={shotId} onClose={() => setAlbumsOpen(false)} /> : null}
      {shot.imageUrl ? <ZoomViewer uri={shot.imageUrl} visible={zoomOpen} onClose={() => setZoomOpen(false)} /> : null}
    </View>
  );

  function beginDone() {
    setError(null);
    setPhaseBoth("pending");
    timer.current = setTimeout(() => {
      commitDone();
    }, UNDO_MS);
  }
}

const doneLine = (keeper: KeeperId, when?: string) => (keeper === "tock" && when ? `Done. ${monthDay(when)} is off my mind.` : "Done. Kept, and off your list.");

function AmountText({ keeper, amount }: { keeper: KeeperId; amount: string }) {
  const { deep } = useKeeperColors(keeper);
  return <Text style={[text.bodyBold, { color: deep, fontVariant: ["tabular-nums"] }]}>{amount}</Text>;
}

// A fact: the label small and quiet above the value. Hair dividers between rows; Move and friends are text buttons.
function Row({ label, value, action, onAction }: { label: string; value: string | null; action?: string; onAction?: () => void }) {
  const p = usePalette();
  return (
    <View
      accessible={!!action}
      accessibilityLabel={action ? [label, value].filter(Boolean).join(", ") : undefined}
      accessibilityActions={action ? [{ name: "rowAction", label: action }] : undefined}
      onAccessibilityAction={action ? () => onAction?.() : undefined}
      style={{ flexDirection: "row", alignItems: "center", paddingVertical: space.m, borderTopWidth: 1, borderColor: p.hair, gap: space.m }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[text.caption, { color: p.ink2 }]}>{label}</Text>
        {value ? (
          <Text selectable style={[text.bodyBold, { color: p.ink }]}>
            {value}
          </Text>
        ) : null}
      </View>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onPress={onAction} hitSlop={8} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={[text.bodyBold, { color: p.ink, textDecorationLine: "underline", textDecorationColor: p.hair2 }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
