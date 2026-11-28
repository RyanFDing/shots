import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";
import { PsstButton, SoftCard, text, usePalette } from "@/design/psst";
import * as kv from "@/lib/kv";
import { SAMPLE_MODE } from "@/lib/sample-mode";

// Once, after someone's first screenshots are in: on the web their library lives in this browser's storage,
// which Safari can clear, so offer the one-time link that gets back to it (docs/SPEC.md, real mode step 7).
const SEEN = "shots.wayBackSeen";

export function WayBack() {
  if (SAMPLE_MODE) return null;
  return <WayBackCard />;
}

function WayBackCard() {
  const p = usePalette();
  const status = useQuery(api.recovery.status, {});
  const progress = useQuery(api.sync.progress, {});
  const [seen, setSeen] = useState<boolean | null>(null);

  useEffect(() => {
    kv.getItemAsync(SEEN).then(
      (v) => setSeen(v === "1"),
      () => setSeen(true),
    );
  }, []);

  if (seen !== false || !status || status.exists || !progress || progress.read === 0) return null;

  const dismiss = () => {
    setSeen(true);
    void kv.setItemAsync(SEEN, "1").catch(() => undefined);
  };

  return (
    <SoftCard style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={[text.bodyBold, { color: p.ink }]}>
        Keep a way back to your screenshots.
      </Text>
      <Text style={[text.body, { color: p.ink2 }]}>
        Your library lives in this browser. If its data is cleared, or you switch phones, a private link is the only way back to it.
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <PsstButton
          kind="filled"
          label="Make a link"
          style={{ flex: 1 }}
          onPress={() => {
            dismiss();
            router.push("/settings");
          }}
        />
        <PsstButton kind="outline" label="Not now" style={{ flex: 1 }} onPress={dismiss} />
      </View>
    </SoftCard>
  );
}
