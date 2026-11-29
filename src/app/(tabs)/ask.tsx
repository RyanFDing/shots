import { NOT_IN_SAMPLES } from "@/components/ask/sampleSearch";
import { useAction, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { AppHeader } from "@/components/today/AppHeader";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";
import { AnswerBlock, FailedBlock, LookingBlock, QuestionBubble, type AskResult, type OnAsk, type Shots } from "@/components/ask/AnswerBlock";
import { fixtureNextAnswer } from "@/components/ask/askNext";
import { Composer } from "@/components/ask/Composer";
import { demoResult, demoShots } from "@/components/ask/demo";
import { CountLine, DEMO_STARTERS, EmptyAsk } from "@/components/ask/EmptyAsk";
import { FIXTURE_SUGGESTIONS, fixtureAnswer, fixtureFollowUp, notInSamples } from "@/components/ask/fixtureAsk";
import { fixtureAnswerFits, isSamBookQuestion, shownQuestion, withFocus } from "@/components/ask/focus";
import { SuggestionChips } from "@/components/ask/SuggestionChips";
import { visibleChips } from "@/components/ask/suggestions";
import { useFocusMemory } from "@/components/today/focusMemory";
import { buildScreen } from "@/components/today/model";
import { text, usePalette } from "@/design/psst";
import { useBigLayout } from "@/lib/bigText";
import { DEMO_FLYER, DEMO_PROGRESS, FIXTURES } from "@/lib/fixtures";
import { isOffline } from "@/lib/offline";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { useSafeQuery } from "@/lib/useSafeQuery";


type Exchange = FunctionReturnType<typeof api.ask.history>[number];
type About = Parameters<OnAsk>[1];
type Pending = { question: string; sent: string; status: "looking" | "failed" | "done"; sentAt: number; result?: AskResult & { questionId: string | null }; demo?: boolean; shots?: Shots; about?: About };

const WEB = process.env.EXPO_OS === "web";

export default function Ask() {
  const p = usePalette();
  const history = useSafeQuery(api.ask.history, {}, []);
  // How many screenshots have been read. The import progress has that number, and it is a far smaller answer than the library.
  const progress = useSafeQuery(api.sync.progress, {}, DEMO_PROGRESS);
  const today = useSafeQuery(api.today.get, { tzOffsetMinutes: new Date().getTimezoneOffset() }, undefined);
  const [focusMemory] = useFocusMemory();
  const { screen } = buildScreen(focusMemory === undefined ? undefined : today, new Set(), undefined, focusMemory ?? null);
  const focusTitle = screen.kind === "focus" ? screen.focus.title : null;
  const askAction = useAction(api.ask.ask);
  const own = useQuery(api.ask.suggestions, FIXTURES ? "skip" : {});
  // A real library is asked the core question first too; the model gets today's date and every screenshot's dates.
  const ownQuestions = (own ?? []).map((s) => s.question);
  const starters = FIXTURES ? DEMO_STARTERS : (progress?.read ?? 0) >= 2 ? ["What's due this week?", ...ownQuestions.filter((q) => q !== "What's due this week?")] : ownQuestions;
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [asked, setAsked] = useState<string[]>([]);
  const [slowFor, setSlowFor] = useState<number | null>(null);
  const [keyboardUp, setKeyboardUp] = useState(false);
  const insets = useSafeAreaInsets();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKeyboardUp(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Sample-data answers (fixtures on, no real answer): the flyer for pottery or a bare "that", else the chip's own screenshot.
  // A follow-up about one screenshot only takes that screenshot's own sample answer, never another one's.
  const fixtureFor = (q: string, about?: About) => {
    if (!FIXTURES) return null;
    if (about) {
      const answer = fixtureNextAnswer(q, about.shotId);
      return answer ? { result: { ...demoResult, answer }, shots: demoShots } : fixtureFollowUp(q, about.shotId);
    }
    return fixtureAnswerFits(q, focusTitle, DEMO_FLYER.title, FIXTURES) ? { result: demoResult, shots: demoShots } : fixtureAnswer(q);
  };

  // `about` is set for an Ask next chip: the question is about that answer's screenshot, not Today's focus.
  async function send(question: string, about?: About) {
    const q = question.trim();
    if (!q || pending?.status === "looking") return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    // Web with a keyboard and mouse: a pressed chip disappears with its question, so focus would fall to <body>; put it
    // back in the Ask field (QA-7 #1). Not on touch screens, where focusing the field would open the keyboard.
    if (process.env.EXPO_OS === "web" && typeof matchMedia === "function" && matchMedia("(pointer: fine)").matches) {
      setTimeout(() => {
        if (document.activeElement === document.body) document.querySelector<HTMLInputElement>('input[aria-label="Ask about a screenshot"]')?.focus();
      }, 100);
    }
    setInput("");
    setAsked((a) => [...a, q]);
    const sentAt = Date.now();
    const sent = about ? `${q} (about: ${about.title})` : withFocus(q, focusTitle);
    setPending({ question: q, sent, status: "looking", sentAt, about });
    const nextAnswer = about && (FIXTURES || isOffline()) ? fixtureFor(q, about) : null;
    if (nextAnswer) {
      setPending({ question: q, sent, status: "done", sentAt, result: { ...nextAnswer.result, questionId: "demo" }, demo: true, shots: nextAnswer.shots, about });
      return;
    }
    const sam = FIXTURES && !about && isSamBookQuestion(q) ? fixtureAnswer(q) : null;
    if (sam) {
      setPending({ question: q, sent, status: "done", sentAt, result: { ...sam.result, questionId: "demo" }, demo: true, shots: sam.shots });
      return;
    }
    const instant = FIXTURES && !about ? fixtureFor(q) : null;
    if (instant) {
      setPending({ question: q, sent, status: "done", sentAt, result: { ...instant.result, questionId: "demo" }, demo: true, shots: instant.shots });
      return;
    }
    if (isOffline()) {
      const fixture = fixtureFor(q, about);
      // Sample mode never reaches for the network: a question the samples can't answer says so, with questions that work.
      if (fixture) setPending({ question: q, sent, status: "done", sentAt, result: { ...fixture.result, questionId: "demo" }, demo: true, shots: fixture.shots, about });
      else if (SAMPLE_MODE) setPending({ question: q, sent, status: "done", sentAt, result: { ...notInSamples, questionId: "sample" }, demo: true, about });
      else setPending({ question: q, sent, status: "failed", sentAt, about });
      return;
    }
    setTimeout(() => setSlowFor(sentAt), 400);
    try {
      const result = await askAction({ question: sent });
      const fixture = !result.found || result.sources.length === 0 ? fixtureFor(q, about) : null;
      if (fixture) {
        setPending({ question: q, sent, status: "done", sentAt, result: { ...fixture.result, questionId: "demo" }, demo: true, shots: fixture.shots, about });
        return;
      }
      setPending({ question: q, sent, status: "done", sentAt, result, about });
    } catch {
      const fixture = FIXTURES ? (fixtureFor(q, about) ?? (about ? null : { result: demoResult, shots: demoShots })) : null;
      if (fixture) setPending({ question: q, sent, status: "done", sentAt, result: { ...fixture.result, questionId: "demo" }, demo: true, shots: fixture.shots, about });
      else setPending({ question: q, sent, status: "failed", sentAt, about });
    }
  }

  const isPendingRow = (ex: Exchange) => pending !== null && ex.question === pending.sent && ex.createdAt >= pending.sentAt - 5000;
  const exchanges: Exchange[] = (history ?? []).filter((ex) => !(pending?.demo && isPendingRow(ex)));
  const synced =
    pending !== null &&
    !pending.demo &&
    pending.status !== "failed" &&
    exchanges.some((ex) => ex._id === pending.result?.questionId || (ex.question === pending.sent && ex.createdAt >= pending.sentAt - 5000));
  const shownPending = synced ? null : pending;
  // The newest answer, spoken: the web through the live region below, iOS through announceForAccessibility.
  const announcement = shownPending?.status === "done" && shownPending.result ? `Answer: ${shownPending.result.answer}` : shownPending?.status === "failed" ? "That didn't work. Try again." : "";
  useEffect(() => {
    if (process.env.EXPO_OS === "ios" && announcement) AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);
  const empty = history !== undefined && exchanges.length === 0 && !shownPending;
  // On a laptop the empty Ask keeps the field right under its suggestions, not 400px below them (CRITIC.md desktop pass 2),
  // and the suggestions stay put while typing, so nothing jumps.
  const windowWidth = useWindowDimensions().width;
  const BIG_TEXT = useBigLayout();
  const wideEmpty = WEB && empty && windowWidth > 600;
  const chips = visibleChips(FIXTURE_SUGGESTIONS, [...exchanges.map((ex) => shownQuestion(ex.question)), ...asked], input, pending?.status === "looking");
  const lastFound = (shownPending?.result ?? exchanges[exchanges.length - 1])?.found === true;
  const lastId = shownPending?.result ? undefined : exchanges[exchanges.length - 1]?._id;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: p.paper }}>
      {WEB ? (
        // The web's one h1 is the headline in the empty state; once there are answers it stays for screen readers only.
        empty ? null : <Text accessibilityRole="header" aria-level={1} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}>Ask about your screenshots</Text>
      ) : (
        <Text maxFontSizeMultiplier={1.67} style={[text.largeTitle, { color: p.ink, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 }]} accessibilityRole="header" aria-level={1}>
          Ask
        </Text>
      )}
      {WEB ? (
        // Web: the same "shots." header as Today and Rooms (CRITIC.md desktop pass 2).
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <AppHeader />
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          ref={scroll}
          style={wideEmpty ? { flexGrow: 0 } : { flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: WEB ? 16 : 0, paddingBottom: 16, gap: 20, justifyContent: empty ? "flex-end" : "flex-start" }}
          onContentSizeChange={() => !empty && scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {empty ? <EmptyAsk starters={starters} onPick={send} showSuggestions={wideEmpty || input.length === 0} /> : null}
          {/* Big browser text (A11Y): the count line scrolls with the suggestions instead of sitting over them. */}
          {empty && (wideEmpty || input.length === 0) && BIG_TEXT ? <CountLine count={progress?.read} /> : null}
          {exchanges.map((ex) => (
            <View key={ex._id} style={{ gap: 14 }}>
              <QuestionBubble question={shownQuestion(ex.question)} />
              <AnswerBlock result={ex} latest={!shownPending && ex._id === lastId} onAsk={send} />
            </View>
          ))}
          {shownPending ? (
            <View style={{ gap: 14 }}>
              <QuestionBubble question={shownPending.question} />
              {shownPending.status === "looking" && slowFor === shownPending.sentAt ? <LookingBlock count={progress?.read} /> : null}
              {shownPending.status === "failed" ? <FailedBlock onRetry={() => send(shownPending.question, shownPending.about)} /> : null}
              {shownPending.status === "done" && shownPending.result ? <AnswerBlock result={shownPending.result} latest asked={shownPending.question} demo={shownPending.demo} shots={shownPending.demo ? shownPending.shots : undefined} onAsk={send} /> : null}
            </View>
          ) : null}
        </ScrollView>
        {/* One always-mounted live region with the newest answer, so a screen reader hears it (docs/A11Y-2.md M2). */}
        {WEB ? (
          <Text accessibilityLiveRegion="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}>
            {announcement}
          </Text>
        ) : null}
        {/* The sample not-found answer lists its own three questions, so the chips would only repeat them. */}
        {!empty && FIXTURES && !lastFound && shownPending?.result?.answer !== NOT_IN_SAMPLES ? <SuggestionChips items={chips} onPick={send} /> : null}
        {empty && (wideEmpty || input.length === 0) && !BIG_TEXT ? <CountLine count={progress?.read} /> : null}
        <View style={{ paddingBottom: WEB || keyboardUp ? 0 : Math.max(insets.bottom, 83) - 8 }}>
          <Composer value={input} onChange={setInput} onSend={() => send(input)} busy={pending?.status === "looking"} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
