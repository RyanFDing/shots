import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";
import { Keeper, KeeperFace, PsstButton, Skeleton, text, usePalette } from "@/design/psst";
import { usePhotoAccess } from "@/lib/photos";
import { useSafeQuery } from "@/lib/useSafeQuery";
import { whenLabel } from "@/lib/web-import-plan";

// The web has no Screenshots album and no automatic reading: people bring screenshots in themselves.
const WEB = process.env.EXPO_OS === "web";

export function ScreenTitle({ children }: { children: string }) {
  const p = usePalette();
  return (
    <Text accessibilityRole="header" aria-level={1} style={[text.headline, { color: p.ink }]}>
      {children}
    </Text>
  );
}

export function LoadingView() {
  return (
    <View accessibilityLabel="Getting today's handful" style={{ gap: 16 }}>
      <Skeleton w="80%" h={34} />
      <Skeleton w="45%" h={18} />
      <Skeleton w="100%" h={190} style={{ borderRadius: 16 }} />
      <Skeleton w="100%" h={50} style={{ borderRadius: 10 }} />
    </View>
  );
}

export function ReadingView({ pending }: { pending: number }) {
  const p = usePalette();
  // The deployment's daily reading total is used up: new screenshots are saved and wait until after the next UTC midnight.
  const [now] = useState(() => Date.now());
  const global = useSafeQuery(api.sync.globalStatus, {}, undefined);
  const pausedUntil = global?.paused ? global.resetsAt : null;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 8 }}>
        <ScreenTitle>{pausedUntil !== null ? "Shots has read all it can for today." : `Reading ${pending} new ${pending === 1 ? "screenshot" : "screenshots"}.`}</ScreenTitle>
        <Text style={[text.body, { color: p.ink2 }]}>
          {pausedUntil !== null
            ? `${pending === 1 ? "Yours is" : "Yours are"} saved and will be read after ${whenLabel(pausedUntil, now)}.`
            : process.env.EXPO_OS === "web"
              ? "Usually a few seconds. Screenshots go to our server and an AI model to be read."
              : "Usually a few seconds. Shots reads new screenshots when you open it. Screenshots go to our server and an AI model to be read."}
        </Text>
      </View>
      <View style={{ backgroundColor: p.fill, borderRadius: 16, padding: 16, flexDirection: "row", gap: 16, minHeight: 150 }}>
        <Skeleton w={96} h={118} />
        <View style={{ flex: 1, gap: 8, paddingTop: 6 }}>
          <Skeleton w="85%" h={12} />
          <Skeleton w="55%" h={12} />
        </View>
        <View style={{ position: "absolute", right: 12, bottom: 12 }}>
          <KeeperFace id="murmur" size={44} />
        </View>
      </View>
      <Skeleton w="100%" h={50} style={{ borderRadius: 10 }} />
    </View>
  );
}

// What api.extract.retryAllFailed answers: how many went back in the line, and whether the day's retries ran out.
export type Retried = { queued: number; limited: boolean; resetsAt: number | null } | null | void;

export function FailedLine({ count, onRetry }: { count: number; onRetry: () => Promise<Retried> }) {
  const p = usePalette();
  const one = count === 1;
  const [note, setNote] = useState<string | null>(null);
  const retry = async () => {
    setNote(null);
    try {
      const r = await onRetry();
      if (r && r.limited) {
        const after = `That's all the retries for today. Try again after ${whenLabel(r.resetsAt ?? Date.now(), Date.now())}.`;
        setNote(r.queued > 0 ? `${r.queued} sent to be read again. ${after}` : after);
      }
    } catch {
      setNote("That didn't work. Try again in a moment.");
    }
  };
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 4 }}>
        <Text accessibilityLiveRegion="polite" style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
          {`${count} couldn't be read. ${WEB ? "Your originals are untouched." : `${one ? "It's" : "They're"} still on your phone.`}`}
        </Text>
        <PsstButton kind="text" label="Try again" onPress={retry} />
      </View>
      {note ? (
        <Text accessibilityLiveRegion="polite" style={[text.caption, { color: p.ink, textAlign: "center" }]}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

// nothing: Today had nothing to show at all (a first pick with no dates), so it doesn't say "that's today's handful".
export function DoneView({ children, nothing = false }: { children?: React.ReactNode; nothing?: boolean }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: "center", gap: 12 }}>
      <Keeper id="tock" size={128} sticker boop />
      <Text accessibilityRole="header" aria-level={1} style={[text.headline, { color: p.ink, textAlign: "center" }]}>
        {nothing ? "Nothing needs you today." : "That's today's handful."}
      </Text>
      <Text style={[text.lead, { color: p.ink2, textAlign: "center" }]}>
        {/* The web sends no notifications, so it doesn't promise to speak up; the calendar events people add do. */}
        {WEB ? "Shots won't ping you on the web. A date you add to your calendar will remind you." : "Quiet from here until something needs you."}
      </Text>
      <View style={{ alignSelf: "stretch", marginTop: 8 }}>{children}</View>
    </View>
  );
}

export function EmptyView() {
  const p = usePalette();
  return (
    <View style={{ alignItems: "center", gap: 12, paddingTop: 48 }}>
      <Keeper id="murmur" size={128} sticker boop />
      <Text accessibilityRole="header" aria-level={1} style={[text.headline, { color: p.ink, textAlign: "center" }]}>
        {WEB ? "Nothing due today." : "No screenshots to keep yet."}
      </Text>
      <Text style={[text.lead, { color: p.ink2, textAlign: "center" }]}>
        {WEB
          ? "Bring in screenshots you saved for a reason: a ticket, a bill, a chat."
          : "Take a screenshot of anything you want to remember: a flyer, a receipt, a plan in a chat. Open Shots to read it and file it into a room."}
      </Text>
    </View>
  );
}

// iPhone only (Today's empty state): with Photos access off, "Pick screenshots" led to Bring and Import, which can't
// see anything, and back to Today, with no pointer to iOS Settings. Same words as the priming screen's denied state.
export function NativeEmptyActions({ onCheck }: { onCheck: () => void }) {
  const p = usePalette();
  const { access, openSettings } = usePhotoAccess();
  if (access === "denied")
    return (
      <>
        <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
          {"Shots can't see your screenshots yet. In iOS Settings → Shots → Photos, choose Selected Photos or Full Access, then come back."}
        </Text>
        <PsstButton kind="filled" label="Open iOS Settings" onPress={openSettings} />
      </>
    );
  return (
    <>
      <PsstButton kind="filled" label="Pick screenshots" onPress={() => router.push("/bring")} />
      <PsstButton kind="text" label="Check for new screenshots" onPress={onCheck} />
    </>
  );
}
