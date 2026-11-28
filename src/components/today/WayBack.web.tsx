import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";
import { PsstButton, SoftCard, text, usePalette } from "@/design/psst";
import * as kv from "@/lib/kv";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { isIPhoneLike, isStandalone } from "@/lib/web-env";

// One card, once, after someone's first screenshots are read (docs/PRO-BAR.md fix B2). On the web their library is
// tied to this browser's storage, which Safari may clear after about a week without a visit unless the site is on
// the Home Screen. In iPhone Safari the card asks for Add to Home Screen; everywhere it points to the private link
// that gets back in (Settings → Open Shots on another device). Dismissing it once is final.
const SEEN = "shots.wayBackSeen";

export function WayBack() {
  if (SAMPLE_MODE) return null;
  return <WayBackCard />;
}

function WayBackCard() {
  const p = usePalette();
  const progress = useQuery(api.sync.progress, {});
  const recovery = useQuery(api.recovery.status, {});
  const [seen, setSeen] = useState<boolean | null>(null);
  const [steps, setSteps] = useState(false);
  const iPhoneTab = isIPhoneLike() && !isStandalone();

  useEffect(() => {
    kv.getItemAsync(SEEN).then(
      (v) => setSeen(v === "1"),
      () => setSeen(true),
    );
  }, []);

  if (seen !== false || !progress || progress.read === 0 || !recovery) return null;
  // Away from iPhone Safari the only point of the card is the link; once one exists, it has nothing to say.
  if (!iPhoneTab && recovery.exists) return null;

  const dismiss = () => {
    setSeen(true);
    void kv.setItemAsync(SEEN, "1").catch(() => undefined);
  };

  return (
    <SoftCard style={{ gap: 10 }}>
      {iPhoneTab ? (
        <>
          <Text accessibilityRole="header" aria-level={2} style={[text.bodyBold, { color: p.ink }]}>
            Add Shots to your Home Screen so Safari keeps your screenshots here.
          </Text>
          <Text style={[text.body, { color: p.ink2 }]}>Share → Add to Home Screen.</Text>
          {steps ? (
            <View style={{ gap: 6 }}>
              <Text style={[text.body, { color: p.ink }]}>1. Tap Share in Safari&apos;s toolbar. It may be under •••.</Text>
              <Text style={[text.body, { color: p.ink }]}>2. Tap Add to Home Screen, then Add.</Text>
              <Text style={[text.body, { color: p.ink }]}>3. Open Shots from your Home Screen from now on.</Text>
            </View>
          ) : null}
        </>
      ) : (
        <>
          <Text accessibilityRole="header" aria-level={2} style={[text.bodyBold, { color: p.ink }]}>
            Keep a way back to your screenshots.
          </Text>
          <Text style={[text.body, { color: p.ink2 }]}>
            Your screenshots are tied to this browser. If it clears its data, or you switch devices, a private link is the only way back in.
          </Text>
        </>
      )}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {iPhoneTab && !steps ? (
          <PsstButton kind="filled" label="Show me how" style={{ flex: 1 }} onPress={() => setSteps(true)} />
        ) : !recovery.exists ? (
          <PsstButton kind="filled" label="Make a link" style={{ flex: 1 }} onPress={() => router.push("/settings")} />
        ) : null}
        <PsstButton kind="outline" label="Not now" style={{ flex: 1 }} onPress={dismiss} />
      </View>
    </SoftCard>
  );
}
