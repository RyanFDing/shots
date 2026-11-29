import { DEMO_STARTERS } from "./starters";
import { NOT_IN_SAMPLES } from "./sampleSearch";
import { useOffline } from "@/lib/offline";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { useSafeQuery } from "@/lib/useSafeQuery";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { isConvexId } from "@/components/remind/ids";
import { defaultReminder, dueParts, nextConfidentDate, savedLabel, whenLabel } from "@/components/remind/plan";
import { KEEPERS, KeeperFace, KeeperLine, PsstButton, ShotSticker, radius, shadow, text, useKeeperColors, usePalette, type KeeperId } from "@/design/psst";
import { FIXTURES } from "@/lib/fixtures";
import { calendarCaption, calendarLabel } from "@/components/today/model";
import { isBillWhat, isRecordWhat } from "@/components/rooms/format";
import { localDay } from "../../../convex/lib/time";
import { askNext, reminderNote } from "./askNext";

const Decor = ({ children }: { children: ReactNode }) => (
  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {children}
  </View>
);

// `href`: sample mode only, for a source that is a scripted flow rather than a screenshot page.
export type AskSource = { screenshotId: Id<"screenshots">; title: string | null; imageUrl: string | null; href?: string };
export type AskResult = { answer: string; found: boolean; sources: AskSource[] };
export type ShotDetail = NonNullable<FunctionReturnType<typeof api.shots.detail>>;
// `shots` lets a caller hand in already-loaded details; otherwise each block subscribes to its own.
export type Shots = Record<string, ShotDetail>;
// A follow-up question and the screenshot it is about, so the server answers about that one.
export type OnAsk = (question: string, about?: { shotId: string; title: string }) => void;

const tz = () => new Date().getTimezoneOffset();

// Dev fixture answers (FIXTURES on, ask failed) are drawn from the demo world: no navigation to ids that are not in Convex, and "now" is the demo Sunday.
const DemoCtx = createContext(false);
const DEMO_NOW = Date.parse("2026-11-15T10:00:00-08:00");
const useNow = () => {
  const demo = useContext(DemoCtx);
  return useState(() => (demo ? DEMO_NOW : Date.now()))[0];
};
const useGo = () => {
  const demo = useContext(DemoCtx);
  // A sample answer still opens its sample screenshot and rooms, which work in sample mode; anything else stays put.
  // Sample answers name screenshots "08-wifi-chat"; the screenshot page knows them as "demo-08".
  return (path: string) => {
    const to = demo ? path.replace(/^\/shot\/(\d{2})-[a-z0-9-]+$/, "/shot/demo-$1") : path;
    if (!demo || /^\/(shot\/demo-|room\/|act\/(mom-pizza|flight-status)$)/.test(to)) router.push(to as never);
  };
};
const ROOM_KEEPER: Record<string, KeeperId> = { deadlines: "tock", chats: "murmur", money: "penny", ideas: "mote" };
const ROOM_NAME: Record<string, string> = { deadlines: "Deadlines", chats: "Chats", money: "Money", ideas: "Ideas", unsorted: "Unsorted" };
const TRY_LINE: Record<KeeperId, string> = {
  tock: "Dates live with Tock. Look in Deadlines.",
  murmur: "Chats live with Murmur. Look in Chats.",
  penny: "Money lives with Penny Pocket. Look in Money.",
  mote: "Ideas live with Mote. Look in Ideas.",
};

export function QuestionBubble({ question }: { question: string }) {
  const p = usePalette();
  return (
    <View style={{ alignSelf: "flex-end", maxWidth: "85%", backgroundColor: p.fill, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12 }}>
      <Text style={[text.body, { color: p.ink }]}>{question}</Text>
    </View>
  );
}

function useShot(id: Id<"screenshots"> | undefined, shots?: Shots) {
  const given = id ? shots?.[id] : undefined;
  const fetched = useSafeQuery(api.shots.detail, id && !given && isConvexId(id) ? { id } : "skip", null);
  return given ?? fetched;
}

function SourceRow({ source, card, shots, answer }: { source: AskSource; card: boolean; shots?: Shots; answer?: string }) {
  const p = usePalette();
  const go = useGo();
  const shot = useShot(source.screenshotId, shots);
  const now = useNow();
  const date = shot ? nextConfidentDate(shot.dates, now, tz()) ?? shot.dates.find((d) => d.confident) ?? null : null;
  const room = shot?.category ?? null;
  const dot = room && ROOM_KEEPER[room] ? KEEPERS[ROOM_KEEPER[room]].main : p.hair2;
  const rawSub = date ? `${date.what} ${whenLabel(date.when)}` : shot?.summary || null;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const subtitle = rawSub && answer && norm(answer).includes(norm(rawSub)) ? null : rawSub;
  const saved = shot ? `saved ${savedLabel(shot.takenAt, now, tz())}` : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${source.title ?? "screenshot"}`}
      onPress={() => go(source.href ?? `/shot/${source.screenshotId}`)}
      style={{ minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, padding: card ? 12 : 0, paddingVertical: card ? 12 : 10, borderRadius: radius.md, boxShadow: card ? shadow.low : undefined, backgroundColor: card ? p.white : "transparent" }}
    >
      <ShotSticker uri={source.imageUrl} title={source.title ?? "Screenshot"} size={card ? 56 : 40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[text.bodyBold, { color: p.ink }]} numberOfLines={2}>{source.title ?? "Untitled screenshot"}</Text>
        {subtitle ? <Text style={[text.caption, { color: p.ink2 }]} numberOfLines={2}>{subtitle}</Text> : null}
        {card && room ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dot, borderWidth: 1, borderColor: p.hair2 }} />
            <Text style={[text.caption, { color: p.ink2 }]}>In {ROOM_NAME[room] ?? "Unsorted"}{saved ? ` · ${saved}` : ""}</Text>
          </View>
        ) : saved && card ? (
          <Text style={[text.caption, { color: p.ink2 }]}>{saved[0]!.toUpperCase() + saved.slice(1)}</Text>
        ) : null}
      </View>
      <SymbolView name="chevron.right" size={13} weight="semibold" tintColor={p.ink2} fallback={<Text aria-hidden style={{ color: p.ink2 }}>›</Text>} />
    </Pressable>
  );
}

// Two-tone answer: the answer in ink, then the source in ink-2 in the same paragraph. No keeper in it.
function FoundAnswer({ result, latest, shots, onAsk, asked }: { result: AskResult; latest: boolean; shots?: Shots; onAsk?: OnAsk; asked?: string }) {
  const p = usePalette();
  const source = result.sources[0];
  const go = useGo();
  const demo = useContext(DemoCtx);
  const [sampleNote, setSampleNote] = useState(false);
  const shot = useShot(source?.screenshotId, shots);
  const now = useNow();
  // Web: a receipt or refund is a record, so there's nothing to add to a calendar (same rule as the screenshot page's
  // web button). A reminder someone already set on it still shows, and the iPhone keeps "Remind me" as before.
  const planned = shot ? defaultReminder(shot.dates, now, tz()) : null;
  const alreadySet = planned ? shot?.dates.find((d) => d.when === planned.date.when)?.reminder?.state === "scheduled" : false;
  const fresh = planned && (alreadySet || process.env.EXPO_OS !== "web" || !isRecordWhat(planned.date.what)) ? planned : null;
  const existing = fresh ? shot?.dates.find((d) => d.when === fresh.date.when)?.reminder : null;
  const reminder = fresh && existing?.state === "scheduled" ? { ...fresh, ...dueParts(existing.dueAt, tz()) } : fresh;
  const isSet = existing?.state === "scheduled";
  const keeper = shot?.category ? ROOM_KEEPER[shot.category] : undefined;
  // Never offer the question that was just asked, nor the amount when the answer already says it.
  const amount = shot?.amount?.trim();
  const next = (latest && shot && onAsk ? askNext(shot, planned?.date.when ?? null, FIXTURES || demo) : []).filter(
    (n) => n.question.toLowerCase() !== asked?.trim().toLowerCase() && !(n.question === "How much is it?" && amount && result.answer.includes(amount)),
  );
  return (
    <View style={{ gap: 14 }}>
      <Text selectable style={[text.body, { color: p.ink }]}>{result.answer}</Text>
      {result.sources.map((s) => (
        <SourceRow key={s.screenshotId} source={s} card shots={shots} answer={result.answer} />
      ))}
      {/* One calendar action and one set of follow-ups belong to one screenshot; an answer drawn from several has neither. */}
      {latest && source && reminder && result.sources.length === 1 ? (
        <View style={{ gap: 8 }}>
          <PsstButton
            kind={isSet ? "outline" : "filled"}
            keeper={keeper ?? "tock"}
            label={isSet ? `Reminder set for ${reminder.label}` : (process.env.EXPO_OS === "web" ? calendarLabel(shot?.category === "money" && isBillWhat(reminder.date.what)) : `Remind me ${reminder.label}`)}
            onPress={() => router.push(`/remind/${source.screenshotId}` as never)}
          />
          <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{process.env.EXPO_OS === "web" ? calendarCaption({ time: reminder.label, sameDay: localDay(reminder.dueAt, tz()) === reminder.date.when.slice(0, 10), closes: /clos/i.test(reminder.date.what), money: shot?.category === "money" && isBillWhat(reminder.date.what) }) : reminderNote(reminder.date.what)}</Text>
          <PsstButton kind="text" label="Wrong date?" onPress={() => (demo ? setSampleNote(true) : go(`/shot/${source.screenshotId}`))} />
          {sampleNote ? (
            <Text accessibilityLiveRegion="polite" style={[text.caption, { color: p.ink2, textAlign: "center" }]}>
              This is a sample screenshot, so its date can&apos;t be changed.
            </Text>
          ) : null}
        </View>
      ) : null}
      {source && shot && next.length > 0 && result.sources.length === 1 ? (
        <View style={{ gap: 8 }}>
          <Text style={[text.caption, { color: p.ink2 }]} accessibilityRole="header" aria-level={2}>Ask next</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {next.map((n) => (
              <Pressable
                key={n.question}
                accessibilityRole="button"
                accessibilityLabel={`Ask: ${n.question}`}
                onPress={() => onAsk?.(n.question, { shotId: source.screenshotId, title: shot.title || source.title || "this screenshot" })}
                style={({ pressed }) => ({ minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.pill, boxShadow: shadow.hair, backgroundColor: pressed ? p.fill : p.white })}
              >
                <Text maxFontSizeMultiplier={1.6} style={[text.body, { color: p.ink }]}>{n.question}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Sample mode's "not in these sample screenshots": three questions that do work, right under the sentence.
function SampleTries({ onAsk }: { onAsk?: OnAsk }) {
  const p = usePalette();
  return (
    <View>
      {DEMO_STARTERS.slice(1, 4).map((q, i) => (
        <Pressable
          key={q}
          accessibilityRole="button"
          onPress={() => onAsk?.(q)}
          style={({ pressed }) => ({ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: i === 0 ? 1 : 0, borderBottomWidth: 1, borderColor: p.hair, backgroundColor: pressed ? p.fill : "transparent" })}
        >
          <Text style={[text.body, { color: p.ink, flex: 1 }]}>{q}</Text>
          <Text aria-hidden style={[text.body, { color: p.ink2 }]}>›</Text>
        </Pressable>
      ))}
    </View>
  );
}

function NoMatch({ result, shots, onAsk }: { result: AskResult; shots?: Shots; onAsk?: OnAsk }) {
  const p = usePalette();
  const go = useGo();
  const demo = useContext(DemoCtx);
  const first = result.sources[0];
  const shot = useShot(first?.screenshotId, shots);
  const room = shot?.category && shot.category !== "unsorted" ? shot.category : null;
  const keeper = room ? ROOM_KEEPER[room] : undefined;
  const colors = useKeeperColors(keeper ?? "tock");
  return (
    <View style={{ gap: 14 }}>
      <Text style={[text.body, { color: p.ink }]}>{result.answer}</Text>
      {result.answer === NOT_IN_SAMPLES ? <SampleTries onAsk={onAsk} /> : null}
      {result.sources.length > 0 ? (
        <View>
          <Text style={[text.caption, { color: p.ink2, marginBottom: 4 }]}>Closest screenshots</Text>
          {result.sources.map((s, i) => (
            <View key={s.screenshotId} style={{ borderTopWidth: i === 0 ? 1 : 0, borderBottomWidth: 1, borderColor: p.hair }}>
              <SourceRow source={s} card={false} shots={shots} />
            </View>
          ))}
        </View>
      ) : null}
      {room && keeper ? (
        <View style={{ gap: 12 }}>
          <View style={{ backgroundColor: colors.tint, borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Decor><KeeperFace id={keeper} size={40} /></Decor>
            <Text style={[text.voice, { color: colors.deep, flex: 1 }]}>{TRY_LINE[keeper]}</Text>
          </View>
          <PsstButton kind="filled" keeper={keeper} label={`Open ${ROOM_NAME[room]}`} onPress={() => go(`/room/${room}`)} />
        </View>
      ) : demo ? null : (
        <PsstButton kind="outline" label="Open Rooms" onPress={() => router.push("/rooms")} />
      )}
    </View>
  );
}

export function AnswerBlock({ result, latest, shots, demo = false, onAsk, asked }: { result: AskResult; latest: boolean; shots?: Shots; demo?: boolean; onAsk?: OnAsk; asked?: string }) {
  const p = usePalette();
  const offline = useOffline();
  return (
    <DemoCtx.Provider value={demo}>
      {/* The web's sample banner already says so on every screen. */}
      {demo && offline && !SAMPLE_MODE ? <Text style={[text.caption, { color: p.ink2 }]}>Showing sample screenshots.</Text> : null}
      {result.found ? <FoundAnswer result={result} latest={latest} shots={shots} onAsk={onAsk} asked={asked} /> : <NoMatch result={result} shots={shots} onAsk={onAsk} />}
    </DemoCtx.Provider>
  );
}

// A keeper line and a three-line skeleton. The skeleton holds still under Reduce Motion.
export function LookingBlock({ count }: { count: number | undefined }) {
  const p = usePalette();
  const still = useReducedMotion();
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (still) return;
    const t = setInterval(() => setOn((v) => !v), 750);
    return () => clearInterval(t);
  }, [still]);
  return (
    <View accessibilityState={{ busy: true }} accessibilityLabel="Looking through your screenshots" style={{ gap: 12 }}>
      <KeeperLine id="murmur">{count === undefined ? "Looking through your screenshots…" : `Looking through your ${count} screenshot${count === 1 ? "" : "s"}…`}</KeeperLine>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: 8, opacity: on ? 1 : 0.55 }}>
        {(["100%", "92%", "60%"] as const).map((w) => (
          <View key={w} style={{ width: w, height: 14, borderRadius: radius.xs, backgroundColor: p.fill2 }} />
        ))}
      </View>
    </View>
  );
}

export function FailedBlock({ onRetry }: { onRetry: () => void }) {
  const p = usePalette();
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Text accessibilityLiveRegion="polite" style={[text.body, { color: p.ink }]}>Couldn&apos;t reach Shots. Check your connection.</Text>
      <PsstButton kind="filled" label="Try again" onPress={onRetry} />
    </View>
  );
}
