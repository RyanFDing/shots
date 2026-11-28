import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { KeeperFace, KEEPERS, radius, space, text, useKeeperColors, usePalette, Wash } from "@/design/psst";
import { PrimaryButton, TextButton } from "@/components/today/Buttons";
import { useBigText } from "@/lib/bigText";
import { rememberCard } from "@/components/today/refocus";
import { dismissAct, setReminderMoved, useActState } from "@/lib/act/store";
import type { ActScenario } from "@/lib/act/types";
import { isReminderStep, reminderCopy } from "./pages";
import { SourceThumb } from "./SourceThumb";

export function ActCard({ scenario }: { scenario: ActScenario }) {
  const p = usePalette();
  const big = useBigText();
  const c = useKeeperColors(scenario.keeper);
  const { undone } = useActState();
  const reminder = scenario.steps.find(isReminderStep);
  const copy = reminder ? reminderCopy(reminder, KEEPERS[scenario.keeper].name) : null;
  const reverted = undone.has(scenario.id);
  const didLine = copy ? (reverted ? copy.reverted : (scenario.didOnOwn ?? copy.done)) : scenario.didOnOwn;

  return (
    <Wash keeper={scenario.keeper} style={{ gap: space.m, borderRadius: radius.lg }}>
      <View accessible accessibilityRole="header" aria-level={2} style={{ flexDirection: "row", alignItems: "center", gap: space.m }}>
        {big ? null : <KeeperFace id={scenario.keeper} size={32} />}
        <Text style={[text.title, { flex: 1, color: p.ink }]}>{scenario.noticed}</Text>
      </View>
      <Text style={[text.caption, { color: p.ink2 }]}>{scenario.why}</Text>
      {didLine ? (
        <View style={{ gap: 0 }}>
          <Text style={[text.body, { color: c.deep }]}>{didLine}</Text>
          {copy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={reverted ? copy.redo : copy.undoHint}
              onPress={() => setReminderMoved(scenario.id, reverted)}
              style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}
            >
              <Text style={[text.bodyBold, { color: p.ink, textDecorationLine: "underline" }]}>{reverted ? copy.redo : copy.undo}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View style={{ flexDirection: big ? "column" : "row", gap: big ? space.s : space.l, alignItems: big ? "flex-start" : "center" }}>
        <SourceThumb source={scenario.source} size={64} />
        <View style={{ flex: big ? undefined : 1, gap: 4 }}>
          <Text style={[text.body, { color: p.ink }]}>{scenario.ready}</Text>
          <Text style={[text.caption, { color: p.ink2 }]}>{`From your screenshot${scenario.source.at ? `, ${scenario.source.at}` : ""}`}</Text>
        </View>
      </View>
      <PrimaryButton label={scenario.cta} onPress={() => router.push(`/act/${scenario.id}` as never)} />
      <TextButton label="Not now" onPress={() => (rememberCard(), dismissAct(scenario.id))} />
    </Wash>
  );
}
