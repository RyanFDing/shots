import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Image } from "expo-image";
import { Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { fixtureShot } from "@/components/remind/fixture";
import { isConvexId } from "@/components/remind/ids";
import { defaultReminder, demoNow, whenLabel } from "@/components/remind/plan";
import { calendarCaption } from "@/components/today/model";
import { localDay } from "../../../convex/lib/time";
import { PsstButton, radius, space, text, usePalette } from "@/design/psst";
import { buildIcs, eventAt, googleCalendarUrl, safeEventTitle } from "@/lib/calendar-links";
import { downloadText } from "@/lib/download";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { useSafeQuery } from "@/lib/useSafeQuery";

const tz = () => new Date().getTimezoneOffset();
const close = () => (router.canGoBack() ? router.back() : router.replace("/today"));

// Web version of the reminder sheet. Nothing on the web can deliver a reminder, so this hands an event to the person's
// own calendar and never calls the reminder mutation or touches notifications.
export default function RemindWeb() {
  const p = usePalette();
  // Web: Escape closes the sheet, like the × button.
  useEffect(() => {
    if (process.env.EXPO_OS !== "web") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const { id } = useLocalSearchParams<{ id: string }>();
  const real = isConvexId(id) && !SAMPLE_MODE;
  const fetched = useSafeQuery(api.shots.detail, real ? { id: id as Id<"screenshots"> } : "skip", null);
  const shot = real ? fetched : (fixtureShot(id) ?? null);
  const [now] = useState(() => (real ? Date.now() : demoNow(tz())));
  const [state, setState] = useState<"idle" | "file" | "google" | "sample">("idle");
  const plan = shot ? defaultReminder(shot.dates, now, tz()) : null;

  // The event at the date's real time (all day when it has none), named for what the date is, with the reminder as its
  // alert. No screenshot text beyond that name, and the name loses any amount (safeEventTitle).
  function event() {
    if (!shot || !plan) return null;
    const at = eventAt(plan.date.when, plan.dueAt);
    if (!at) return null;
    // The event is the way back to Shots without push (docs/PRO-BAR.md, "Coming back without push"): its notes hold
    // a link to the screenshot. The link carries no screenshot text, only the page address.
    const back = `Open in Shots: ${location.origin}${(process.env.EXPO_BASE_URL ?? "").replace(/\/+$/, "")}/shot/${id}`;
    return { title: safeEventTitle(plan.date.what || shot.title, shot.category), ...at, notes: back, details: back };
  }

  function addToCalendar() {
    const e = event();
    if (!e) return;
    if (!real) return setState("sample");
    downloadText("reminder.ics", buildIcs(e));
    setState("file");
  }

  function google() {
    const e = event();
    if (!e) return;
    if (!real) return setState("sample");
    window.open(googleCalendarUrl(e), "_blank", "noopener");
    setState("google");
  }

  const money = shot?.category === "money";
  const keeper = ({ deadlines: "tock", chats: "murmur", money: "penny", ideas: "mote" } as const)[(shot?.category ?? "") as "deadlines"];
  const caption = plan
    ? calendarCaption({
        time: `${plan.day.slice(0, 3)} ${plan.clock}`,
        sameDay: localDay(plan.dueAt, tz()) === plan.date.when.slice(0, 10),
        closes: /clos/i.test(plan.date.what),
        money,
      })
    : "";
  // The file or page only offers the event; nothing is saved until the person adds it there.
  const note =
    state === "sample"
      ? "This is a sample, so nothing was added. With your own screenshot you'd get the event here."
      : state === "file"
        ? "Calendar file ready. Open it, then tap Add."
        : state === "google"
          ? "Google Calendar opened. Tap Save there to keep it. It uses your Google alert settings."
          : null;

  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingBottom: space.xxl, gap: space.l }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.m }}>
          <Text accessibilityRole="header" aria-level={1} maxFontSizeMultiplier={1.84} style={[text.headline, { flex: 1, color: p.ink }]}>
            Where should it go?
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: pressed ? p.fill2 : p.fill, alignItems: "center", justifyContent: "center" })}>
            <Text style={[text.bodyBold, { color: p.ink, fontSize: 20, lineHeight: 22 }]}>{"\u00d7"}</Text>
          </Pressable>
        </View>
        {shot === undefined ? <Text style={[text.lead, { color: p.ink2 }]}>Opening your screenshot.</Text> : null}
        {shot === null ? <Text style={[text.lead, { color: p.ink2 }]}>I can&apos;t find that screenshot. It may have been deleted.</Text> : null}
        {shot && !plan ? <Text style={[text.lead, { color: p.ink2 }]}>This screenshot has no upcoming date, so there is nothing to put in your calendar.</Text> : null}
        {shot && plan ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.m }}>
            <View style={{ width: 64, height: 88, borderRadius: radius.md, borderWidth: 1, borderColor: p.hair, backgroundColor: p.fill, overflow: "hidden" }}>
              {shot.imageUrl ? <Image source={{ uri: shot.imageUrl }} accessibilityLabel={shot.title} contentFit="cover" style={{ flex: 1 }} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[text.bodyBold, { color: p.ink }]} numberOfLines={2}>
                {shot.title || "Screenshot"}
              </Text>
              <Text style={[text.body, { color: p.ink2 }]}>{`${plan.date.what} ${whenLabel(plan.date.when)}.`}</Text>
            </View>
          </View>
        ) : null}
        {plan ? (
          <View style={{ gap: space.s }}>
            <PsstButton kind="filled" label="Calendar app" keeper={keeper} onPress={addToCalendar} />
            <PsstButton kind="outline" label="Google Calendar" onPress={google} />
            <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{caption}</Text>
            {note ? (
              <Text accessibilityLiveRegion="polite" style={[text.bodyBold, { color: p.ink, textAlign: "center" }]}>
                {note}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
