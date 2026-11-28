import { useConvexAuth } from "convex/react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { PsstButton, text, usePalette } from "@/design/psst";
import { useDeleteEverything } from "@/lib/delete-everything";
import { SAMPLE_MODE } from "@/lib/sample-mode";

// The three privacy facts (HANDOFF rule 9), worded as docs/PRO-BAR.md fix M3 says, as plain text with no check
// marks. The last line is the delete itself: one tap asks, a second one deletes.
export const PRIVACY_FACTS = ["Screenshots go to our server and an AI model to be read.", "We don't sell your data.", "Delete everything anytime."] as const;

export function PrivacyLines() {
  const p = usePalette();
  const { isAuthenticated } = useConvexAuth();
  const deleteEverything = useDeleteEverything();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  // Nothing to delete before an account exists, or in sample mode: the last line is then just the fact.
  const canDelete = isAuthenticated && !SAMPLE_MODE;

  async function confirm() {
    setBusy(true);
    const { deleted } = await deleteEverything();
    setBusy(false);
    setAsking(false);
    // The delete runs in passes on the server, so the line says it has started, not that it is finished (1100-review #6).
    setResult(deleted ? "Deleting everything. It's cleared from this screen now; our server is deleting the rest in the background." : "Nothing was deleted. Check your connection and try again.");
  }

  return (
    <View style={{ gap: 4 }}>
      <Text style={[text.body, { color: p.ink2 }]}>{PRIVACY_FACTS[0]}</Text>
      <Text style={[text.body, { color: p.ink2 }]}>{PRIVACY_FACTS[1]}</Text>
      {canDelete ? (
        <Pressable accessibilityRole="button" onPress={() => setAsking(true)} style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}>
          <Text style={[text.body, { color: p.ink, textDecorationLine: "underline" }]}>{PRIVACY_FACTS[2]}</Text>
        </Pressable>
      ) : (
        <Text style={[text.body, { color: p.ink2 }]}>{PRIVACY_FACTS[2]}</Text>
      )}
      {asking ? (
        <View style={{ gap: 8, paddingTop: 8 }} accessibilityLiveRegion="polite">
          <Text style={[text.bodyBold, { color: p.ink }]}>Delete all your screenshots and readings? This can&apos;t be undone.</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <PsstButton kind="outline" danger label="Delete everything" onPress={confirm} disabled={busy} style={{ flex: 1 }} />
            <PsstButton kind="filled" label="Keep" onPress={() => setAsking(false)} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
      {result ? (
        <Text accessibilityLiveRegion="polite" style={[text.body, { color: p.ink }]}>
          {result}
        </Text>
      ) : null}
    </View>
  );
}
