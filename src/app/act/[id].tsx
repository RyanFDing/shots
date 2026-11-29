import * as Haptics from "expo-haptics";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ConfirmPage, DonePage, EditPage, MovePage, type Edit } from "@/components/act/FlowViews";
import { Fade } from "@/components/act/Motion";
import { PizzaOrderFlow } from "@/components/act/PizzaOrderFlow";
import { buildPages, isFixtureAct, isReminderStep, nextLabel } from "@/components/act/pages";
import { KeeperFace, PsstButton, text, usePalette } from "@/design/psst";
import { play as playSfx } from "@/lib/sfx";
import { effectLabel, realEffectEnd, runEffect, type EffectResult } from "@/lib/act/effects";
import { DEMO_ACTS } from "@/lib/act/scenarios";
import { PIZZA_ORDER } from "@/lib/act/scenarios/pizzaOrder";
import { EU261_CLAIM_ACT_ID, scenario as FLIGHT_STATUS } from "@/lib/act/scenarios/flightStatus";
import { completeAct, setReminderMoved, useActState } from "@/lib/act/store";
import { getDetectedAct } from "@/lib/act/useDetectedActs";
import { FIXTURES } from "@/lib/fixtures";
import { CloseButton } from "@/components/CloseButton";
import { useEscapeClose } from "@/lib/useEscapeClose";
import { focusScreenHeading } from "@/lib/route-focus";

const close = () => (router.canGoBack() ? router.back() : router.replace("/today"));
const finish = () => router.dismissTo("/today");

export default function Act() {
  const p = usePalette();
  // Web: Escape closes the sheet, like the × button.
  useEscapeClose(close);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const found = (FIXTURES ? DEMO_ACTS.find((a) => a.id === id) : undefined) ?? getDetectedAct(id);
  const scenario = useMemo(() => (found?.flowKeeper ? { ...found, keeper: found.flowKeeper } : found), [found]);
  const { undone } = useActState();
  const pages = useMemo(() => buildPages(scenario?.steps ?? []), [scenario]);
  const [index, setIndex] = useState(0);
  const [ordering, setOrdering] = useState(false);
  const [orderingFor, setOrderingFor] = useState(id);
  if (orderingFor !== id) {
    setOrderingFor(id);
    setOrdering(false);
  }
  // Web: each step replaces the button that was pressed, so focus goes back to the sheet's heading (QA-4 #3).
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    const t = setTimeout(focusScreenHeading, 100);
    return () => clearTimeout(t);
  }, [index, ordering]);
  const [edits, setEdits] = useState<Record<number, Edit>>({});
  const [results, setResults] = useState<Record<number, EffectResult>>({});
  const [openLabels, setOpenLabels] = useState<Record<number, string | null>>({});
  const page = pages[index];
  const fixture = scenario ? isFixtureAct(scenario, FIXTURES) : false;
  // Also on the edit page, so it can say what the next screen will open instead of "can't yet".
  const confirmStep = scenario && (page?.kind === "confirm" || page?.kind === "edit") ? scenario.steps[page.step] : undefined;
  const confirmIndex = page?.kind === "confirm" || page?.kind === "edit" ? page.step : -1;

  useEffect(() => {
    // The web sample opens nothing (onConfirm below), so no screen there may say Messages, Mail or Calendar will open.
    if (fixture || SAMPLE_MODE || !confirmStep) return;
    let live = true;
    effectLabel(confirmStep).then((label) => live && setOpenLabels((all) => ({ ...all, [confirmIndex]: label })));
    return () => {
      live = false;
    };
  }, [fixture, confirmStep, confirmIndex]);

  useEffect(() => {
    if (scenario && page?.kind === "done") {
      completeAct(scenario.id);
      // The claim is the end of the sample flight story: Today shouldn't still offer "NW 88 is running late".
      if (scenario.id === EU261_CLAIM_ACT_ID) completeAct(FLIGHT_STATUS.id);
    }
  }, [scenario, page?.kind]);

  if (!scenario)
    return (
      <>
        <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: "center" }}>
          <Text style={[text.headlineCard, { color: p.ink }]}>This one is gone.</Text>
          <Text style={[text.body, { color: p.ink2 }]}>It is no longer on Today.</Text>
          <PsstButton kind="filled" label="Close" onPress={close} />
        </View>
      </>
    );

  const editFor = (i: number): Edit => {
    const s = scenario.steps[i];
    const base = s.kind === "draft-message" || s.kind === "email-draft" ? { body: s.body, subject: s.kind === "email-draft" ? s.subject : "" } : { body: "", subject: "" };
    return edits[i] ?? base;
  };
  const go = (n: number) => setIndex(Math.max(0, Math.min(pages.length - 1, n)));
  const feedback = (kind: "light" | "success") => {
    const run = kind === "success" ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    run.catch(() => undefined);
  };

  const body = () => {
    if (ordering) return <PizzaOrderFlow scenario={scenario} sent={editFor(0).body} onPlaced={() => completeAct(scenario.id)} onClose={close} />;
    if (page.kind === "done") {
      const lastIndex = scenario.steps.findLastIndex((s) => !isReminderStep(s));
      const end = fixture ? null : realEffectEnd(scenario.steps[lastIndex], results[lastIndex]);
      return <DonePage scenario={scenario} fixture={fixture} end={end} onClose={finish} />;
    }
    const step = scenario.steps[page.step];
    if (page.kind === "move" && isReminderStep(step))
      return (
        <MovePage
          scenario={scenario}
          step={step}
          moved={!undone.has(scenario.id)}
          nextLabel={nextLabel(scenario.steps[page.step + 1])}
          onToggle={() => {
            feedback("light");
            setReminderMoved(scenario.id, undone.has(scenario.id));
          }}
          onNext={() => go(index + 1)}
        />
      );
    if (page.kind === "edit")
      return <EditPage scenario={scenario} step={step} edit={editFor(page.step)} fixture={fixture} openLabel={openLabels[page.step] ?? null} onChange={(e) => setEdits((all) => ({ ...all, [page.step]: e }))} onNext={() => go(index + 1)} />;
    if (page.kind === "confirm") {
      const before = scenario.steps[page.step - 1];
      const reply = step.kind === "order" && before?.kind === "draft-message" && before.reply ? { to: before.to, text: before.reply } : undefined;
      return (
        <ConfirmPage
          scenario={scenario}
          step={step}
          final={page.final}
          edit={editFor(page.step)}
          fixture={fixture}
          reply={reply}
          onEdit={step.kind === "order" ? undefined : () => go(index - 1)}
          openLabel={openLabels[page.step] ?? null}
          onConfirm={async () => {
            // The web sample never opens the person's real Messages or Mail (docs/reviews/0700-review.md M1, rule 8):
            // its done line already says what would have happened, and nothing leaves the page.
            feedback("light");
            playSfx("confirm");
            // A fast tap can come before the step's open label has loaded: look it up now instead of ending on "can't".
            let label = openLabels[page.step];
            if (!SAMPLE_MODE && !fixture && label === undefined) label = await effectLabel(step).catch(() => null);
            const live = !SAMPLE_MODE && (fixture || label);
            // A detected (non-sample) act opened by URL in the sample has nothing to open either: "fallback" keeps its end
            // honest ("Shots can't send this yet"), never "Messages says it was sent" (docs/REVIEW-5.md).
            const result: EffectResult = SAMPLE_MODE ? (fixture ? "done" : "fallback") : live ? await runEffect(step, editFor(page.step)) : "fallback";
            setResults((all) => ({ ...all, [page.step]: result }));
            if (result === "done" || result === "opened") playSfx("sent");
            feedback(fixture || result === "done" ? "success" : "light");
            // Scripted reply/order/tracker only for the demo fixture; real acts keep the plain order confirm and never claim an order.
            if (fixture && scenario.id === PIZZA_ORDER.scenarioId && step.kind === "draft-message") return setOrdering(true);
            go(index + 1);
          }}
        />
      );
    }
    return null;
  };

  return (
    <>
      <SafeAreaView edges={["bottom"]} style={{ flex: 1, backgroundColor: p.paper }}>
        <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {process.env.EXPO_OS === "web" ? (
                <Text accessibilityRole="header" aria-level={1} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}>
                  {scenario.source.title}
                </Text>
              ) : null}
              <KeeperFace id={scenario.keeper} size={32} />
              <Text style={[text.caption, { color: p.ink2 }]}>{ordering ? "Pizza for tonight" : fixture ? "" : page.kind === "done" ? "Finished" : `Step ${index + 1} of ${pages.length - 1}`}</Text>
            </View>
            {page.kind !== "done" ? <CloseButton onPress={close} /> : null}
          </View>
          <Fade key={ordering ? "order" : index}>{body()}</Fade>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
