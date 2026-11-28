import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { lineFor, type Room } from "@/components/tabs/helpers";
import { ZoomViewer } from "@/components/tabs/ZoomViewer";
import { dateLabel, defaultReminder, monthDay, reminderLabel } from "@/components/rooms/format";
import { KeeperFace, KeeperLine, PsstButton, ShotSticker, Skeleton, SoftCard, text, useKeeperColors, usePalette, keeperForRoom, type KeeperId } from "@/design/psst";
import { RoomWash } from "@/components/rooms/RoomWash";
import { FIXTURES } from "@/lib/fixtures";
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
    reason: r.reason ? `it's ${/^[aeiou]/i.test(r.reason) ? "an" : "a"} ${r.reason}` : "",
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

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const shotId = id as Id<"screenshots">;
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const demoOn = useDemoFallback();
  const demoRow = demoOn && isDemoId(id) ? demoById(id) : null;
  const isDemo = demoOn && isDemoId(id);
  const realShot = useSafeQuery(api.shots.detail, isDemo ? "skip" : { id: shotId }, null);
  const shot = isDemo ? (demoRow ? demoDetail(demoRow) : null) : realShot;
  const markOpened = useSafeMutation(api.shots.markOpened);
  const markDone = useSafeMutation(api.shots.done);
  const move = useSafeMutation(api.shots.move);
  const retry = useSafeMutation(api.extract.retry);
  const reminders = useReminderActions();
  const [moveOpen, setMoveOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [albumsOpen, setAlbumsOpen] = useState(false);
  const albums = useSafeQuery(api.albums.forShot, isDemo ? "skip" : { screenshotId: shotId }, undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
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
          <Text style={[text.lead, { color: p.ink2 }]}>It may have been deleted.</Text>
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
  const primary = withReminder ?? dates.find((d) => defaultReminder(d.when)) ?? dates[0] ?? null;
  const suggestion = primary && !withReminder ? defaultReminder(primary.when) : null;
  const reminderRow = withReminder?.reminder
    ? reminderLabel(withReminder.reminder.dueAt, withReminder.when)
    : dates.some((d) => d.reminder?.state === "sent")
      ? "Sent"
      : "Off";
  const finished = phase !== "idle";

  const retryNode =
    shot.status === "failed" ? (
      <SoftCard style={{ gap: 8 }}>
        <Text style={[text.bodyBold, { color: p.ink }]}>{"Couldn't read this one."}</Text>
        <Text style={[text.body, { color: p.ink2 }]}>Your screenshot is still on your phone.</Text>
        <PsstButton kind="outline" label="Try reading it again" onPress={() => (isDemo ? undefined : retry({ screenshotId: shotId }).catch(() => undefined))} />
      </SoftCard>
    ) : shot.status !== "ready" ? (
      <SoftCard>
        <Text style={[text.bodyBold, { color: p.ink }]}>Reading this one.</Text>
        <Text style={[text.body, { color: p.ink2 }]}>It will fill in here in a moment.</Text>
      </SoftCard>
    ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, paddingTop: top, paddingBottom: 24, gap: 12 }}>
        <RoomWash keeper={keeper} muted={finished || !isRoom} style={{ paddingVertical: 20, alignItems: "center" }}>
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Open full size"
            disabled={!shot.imageUrl}
            onPress={() => setZoomOpen(true)}
          >
            <ShotSticker uri={shot.imageUrl} title={shot.title || "Screenshot"} size={150} />
          </Pressable>
        </RoomWash>

        {retryNode}

        {shot.status === "ready" ? (
          <>
            <View style={{ gap: 6, marginTop: 4 }}>
              <Text maxFontSizeMultiplier={1.84} accessibilityRole="header" aria-level={1} style={[text.headlineCard, { color: p.ink }]}>
                {shot.title || "Screenshot"}
              </Text>
              {shot.summary ? <Text style={[text.lead, { color: p.ink }]}>{shot.summary}</Text> : null}
              {shot.amount ? <AmountText keeper={keeper} amount={shot.amount} /> : null}
            </View>

            <View>
              {dates.map((d) => (
                <Row key={d.when + d.what} label={d.what} value={dateLabel(d.when)} />
              ))}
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
              <Row
                label={`Filed in ${roomLabel}`}
                value={shot.reason ? `Because ${shot.reason.charAt(0).toLowerCase()}${shot.reason.slice(1)}`.replace(/\.?$/, ".") : shot.userMoved ? "Moved by you." : null}
                action="Move"
                onAction={() => setMoveOpen(true)}
              />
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

            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 }}>
              <KeeperFace id={keeper} size={36} />
              <View style={{ flex: 1 }}>
                <KeeperLine id={keeper}>{finished ? doneLine(keeper, primary?.when) : (line ?? "")}</KeeperLine>
              </View>
            </View>

            {shot.title || shot.summary ? (
              <PsstButton
                kind="text"
                label="Share this screenshot"
                onPress={() => {
                  setError(null);
                  shareScreenshot({ uri: isDemo ? shot.imageUrl : null, title: shot.title, message: shot.summary }).catch(() => setError("That didn't work. Try again in a moment."));
                }}
              />
            ) : null}
            {!finished ? <PsstButton kind="text" label="Mark as done" onPress={() => beginDone()} /> : null}
            {FIXTURES && withReminder && !isDemo ? (
              <PsstButton kind="text" label="Fire reminder now (dev)" onPress={() => reminders.fireNow(shotId).catch(() => setError("That didn't work. Try again in a moment."))} />
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {shot.status === "ready" ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 12), paddingTop: 8, gap: 8 }}>
          {finished ? (
            <>
              <UndoToast
                message={`Marked done. ${withReminder ? "Reminder off. " : ""}Kept in ${roomLabel}.`}
                onUndo={
                  phase === "pending"
                    ? () => {
                        if (timer.current) clearTimeout(timer.current);
                        setPhaseBoth("idle");
                      }
                    : undefined
                }
              />
              <PsstButton kind="filled"
                label={`Back to ${roomLabel}`}
                onPress={async () => {
                  await commitDone();
                  router.back();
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
                    ? primary
                      ? category === "money"
                        ? "Add due date to Calendar"
                        : "Add to Calendar"
                      : "No date to add"
                    : primary
                      ? suggestion
                        ? `Remind me ${suggestion.short}`
                        : "Remind me"
                      : "Choose a reminder time"
                }
                disabled={!primary}
                onPress={() => {
                  // The reminder sheet explains the notification, asks for permission when it is still undecided,
                  // and says so plainly when notifications are off. Today's "Remind me" opens the same sheet.
                  if (primary) router.push(`/remind/${id}` as never);
                }}
              />
              <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
                {WEB && primary
                  ? `${suggestion ? `Reminder ${suggestion.short}. ` : ""}${category === "money" ? "Shots never pays or moves money." : "Your calendar does the reminding."}`
                  : suggestion
                    ? `One reminder, ${suggestion.long}. Change it or turn it off later.`
                    : primary
                      ? "One reminder. Change it or turn it off later."
                      : "No date found on this one, so there is nothing to remind you about yet."}
              </Text>
            </>
          )}
          {error ? <Text style={[text.caption, { color: p.danger, textAlign: "center" }]}>{error}</Text> : null}
        </View>
      ) : null}

      <MoveSheet
        visible={moveOpen}
        current={category}
        onClose={() => setMoveOpen(false)}
        onMove={(room) => {
          setMoveOpen(false);
          if (isDemo) return;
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

function Row({ label, value, action, onAction }: { label: string; value: string | null; action?: string; onAction?: () => void }) {
  const p = usePalette();
  return (
    <View
      accessible={!!action}
      accessibilityLabel={action ? [label, value].filter(Boolean).join(", ") : undefined}
      accessibilityActions={action ? [{ name: "rowAction", label: action }] : undefined}
      onAccessibilityAction={action ? () => onAction?.() : undefined}
      style={{ flexDirection: "row", alignItems: "center", minHeight: 60, paddingVertical: 10, borderTopWidth: 1, borderColor: p.hair, gap: 12 }}
    >
      <View style={{ flex: 1 }}>
        <Text style={[text.bodyBold, { color: p.ink }]}>{label}</Text>
        {value ? (
          <Text selectable style={[text.caption, { color: p.ink2 }]}>
            {value}
          </Text>
        ) : null}
      </View>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onPress={onAction} hitSlop={8} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={[text.bodyBold, { color: p.ink, textDecorationLine: "underline" }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
