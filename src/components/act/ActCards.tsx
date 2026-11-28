import { router } from "expo-router";
import { useEffect } from "react";
import { Alert, AppState, Pressable, Text, View } from "react-native";
import { KEEPERS, space, text, usePalette } from "@/design/psst";
import { Row } from "@/components/today/Row";
import { Thumb } from "@/components/today/Thumb";
import { DEMO_ACTS } from "@/lib/act/scenarios";
import { EU261_CLAIM_ACT_ID } from "@/lib/act/scenarios/flightStatus";
import { dismissAct, resetActs, setReminderMoved, useActState } from "@/lib/act/store";
import type { ActScenario } from "@/lib/act/types";
import { useDetectedActs } from "@/lib/act/useDetectedActs";
import { FIXTURES } from "@/lib/fixtures";
import { isReminderStep, reminderCopy } from "./pages";
import { Fade } from "./Motion";

// Short chip word for a draft's cta ("Review live flight status" -> "Review"); the full cta stays the accessibility label.
const chipWord = (cta: string) => {
  const w = cta.trim().split(/\s+/)[0] ?? cta;
  return w.length <= 8 ? w : "Open";
};

// A draft that comes with something Shots already did on its own (the sample flight moves its reminder) says so in
// the row, as the big card used to; Undo stays on the act screen.
function ActRow({ scenario, undone }: { scenario: ActScenario; undone: boolean }) {
  const open = () => router.push(`/act/${scenario.id}` as never);
  const step = scenario.steps.find(isReminderStep);
  const did = step && !undone ? (scenario.didOnOwn ?? reminderCopy(step, KEEPERS[scenario.keeper].name).done) : null;
  return (
    <Row
      thumb={<Thumb uri={scenario.source.image} title={scenario.source.title} width={48} height={48} round={6} />}
      title={scenario.noticed}
      subtitle={did ?? scenario.ready}
      chip={{ label: scenario.steps[0]?.kind === "draft-message" ? "See reply" : chipWord(scenario.cta), a11yLabel: `${scenario.noticed} ${scenario.cta}`, onPress: open }}
      onOpen={open}
      nativeMenu={() =>
        Alert.alert(scenario.noticed, undefined, [
          { text: "Not now", onPress: () => dismissAct(scenario.id) },
          { text: "Open", onPress: open },
          { text: "Cancel", style: "cancel" },
        ])
      }
      menu={[
        { label: "Not now", onPress: () => dismissAct(scenario.id), removes: true },
        { label: "Open", onPress: open },
      ]}
    />
  );
}

function useActLists() {
  const { dismissed, completed, undone } = useActState();
  const detected = useDetectedActs();
  // The sample claim says the flight already landed 6 hours late, while Today's NW 88 card says it's running late:
  // it's only reached from the end of that flight's story, never as its own Today card (QA-5 #3).
  const acts = (FIXTURES ? DEMO_ACTS.filter((a) => a.id !== EU261_CLAIM_ACT_ID) : detected).filter((x) => x.steps.length > 0);
  const [first, ...rest] = acts.filter((x) => !dismissed.has(x.id) && !completed.has(x.id));
  const moved = acts.flatMap((x) => {
    const step = x.steps.find(isReminderStep);
    return step && x !== first && !rest.includes(x) && !undone.has(x.id) ? [{ id: x.id, step, keeper: x.keeper }] : [];
  });
  return { first, rest, moved, undone };
}

// How many drafts Today could show (the first card plus the rows under it).
// hide: screenshot ids already on Today (the hero and the rows), so a draft about the same screenshot isn't shown twice.
// Sample drafts name screenshots "15-utility-bill"; Today calls the same one "demo-15".
const sameShot = (shotId: string | undefined, ids: readonly string[]) =>
  !!shotId && (ids.includes(shotId) || ids.includes(shotId.replace(/^(\d{2})-[a-z0-9-]+$/, "demo-$1")));

export function useActCount(hide: readonly string[] = []) {
  const { first, rest } = useActLists();
  return [first, ...rest].filter((a) => !!a && !sameShot(a.source.shotId, hide)).length;
}

export function useHasActs() {
  const { first, moved } = useActLists();
  return !!first || moved.length > 0;
}

// limit: how many drafts Today has room for (src/components/today/budget.ts). The rest wait in the rooms.
export function ActCards({ limit = Infinity, hide = [] }: { limit?: number; hide?: readonly string[] }) {
  const p = usePalette();
  const lists = useActLists();
  const shown = [lists.first, ...lists.rest].filter((a): a is NonNullable<typeof a> => !!a && !sameShot(a.source.shotId, hide));
  const first = limit > 0 ? shown[0] : undefined;
  const rest = shown.slice(1, Math.max(1, limit));
  const { moved } = lists;
  useEffect(() => {
    if (!FIXTURES) return;
    const sub = AppState.addEventListener("change", (st) => st === "active" && resetActs());
    return () => sub.remove();
  }, []);
  if (!first && moved.length === 0) return null;
  return (
    <View style={{ gap: space.l }}>
      {first ? (
        <>
          <Text accessibilityRole="header" aria-level={2} style={[text.label, { color: p.ink2 }]}>Ready for you</Text>
          <View>
            {[first, ...rest].map((a) => (
              <Fade key={a.id}>
                <ActRow scenario={a} undone={lists.undone.has(a.id)} />
              </Fade>
            ))}
            <View style={{ borderTopWidth: 1, borderTopColor: p.hair }} />
          </View>
        </>
      ) : null}
      {moved.map(({ id, step, keeper }) => {
        const copy = reminderCopy(step, KEEPERS[keeper].name);
        return (
          <View key={id} style={{ gap: 0 }}>
            <Text style={[text.body, { color: p.ink }]}>{copy.done}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.undoHint}
              onPress={() => setReminderMoved(id, false)}
              style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}
            >
              <Text style={[text.bodyBold, { color: p.ink, textDecorationLine: "underline" }]}>{copy.undo}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
