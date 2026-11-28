import { useAction, useQuery } from "convex/react";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";
import { PsstButton, SoftCard, text, usePalette } from "@/design/psst";
import * as kv from "@/lib/kv";
import { recoveryLink } from "@/lib/recovery-link";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { isIPhoneLike, isStandalone } from "@/lib/web-env";

// One card, once, after someone's first screenshots are read (docs/PRO-BAR.md fix B2). On the web their library is
// tied to this browser's storage, which Safari may clear after about a week without a visit unless the site is on
// the Home Screen. In iPhone Safari the card asks for Add to Home Screen; everywhere it points to the private link
// that gets back in (Settings → Open Shots on another device). Dismissing it once is final.
const SEEN = "shots.wayBackSeen";
const BASE = (process.env.EXPO_BASE_URL ?? "").replace(/\/+$/, "");

export function WayBack() {
  if (SAMPLE_MODE) return null;
  return <WayBackCard />;
}

function WayBackCard() {
  const p = usePalette();
  const progress = useQuery(api.sync.progress, {});
  const recovery = useQuery(api.recovery.status, {});
  const [seen, setSeen] = useState<boolean | null>(null);
  const makeRecovery = useAction(api.recovery.create);
  // null: no link made here yet. copied=false means the browser refused the clipboard, so the link is shown to copy by hand.
  const [made, setMade] = useState<{ link: string; copied: boolean } | null>(null);
  const [making, setMaking] = useState(false);
  const [failed, setFailed] = useState(false);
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

  const makeLink = async () => {
    setMaking(true);
    setFailed(false);
    try {
      const { code } = await makeRecovery({});
      const link = recoveryLink(location.origin, BASE, code);
      let copied = false;
      try {
        await navigator.clipboard.writeText(link);
        copied = true;
      } catch {
        // Clipboard blocked: the link is shown below instead.
      }
      setMade({ link, copied });
    } catch {
      setFailed(true);
    } finally {
      setMaking(false);
    }
  };

  return (
    <SoftCard style={{ gap: 10 }}>
      {iPhoneTab ? (
        <>
          <Text accessibilityRole="header" aria-level={2} style={[text.bodyBold, { color: p.ink }]}>
            Make your private link first.
          </Text>
          <Text style={[text.body, { color: p.ink2 }]}>
            A Home Screen app may start with nothing in it. Your link opens this library there. Treat it like a password. It works once.
          </Text>
          {made ? (
            <View style={{ gap: 6 }}>
              <Text style={[text.bodyBold, { color: p.ink }]}>{made.copied ? "Your link is copied." : "Copy your link."}</Text>
              {made.copied ? null : (
                <Text selectable style={[text.body, { color: p.ink }]}>
                  {made.link}
                </Text>
              )}
              <Text style={[text.body, { color: p.ink }]}>1. Tap Share in Safari&apos;s toolbar. It may be under •••.</Text>
              <Text style={[text.body, { color: p.ink }]}>2. Tap Add to Home Screen, then Add.</Text>
              <Text style={[text.body, { color: p.ink }]}>3. Open the icon and paste your link.</Text>
            </View>
          ) : null}
          {failed ? <Text style={[text.body, { color: p.danger }]}>That didn&apos;t work. Check your connection and try again.</Text> : null}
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
        {iPhoneTab ? (
          <PsstButton kind="filled" label={making ? "Making…" : made ? "Make it again" : "Make my link"} style={{ flex: 1 }} disabled={making} onPress={() => void makeLink()} />
        ) : !recovery.exists ? (
          <PsstButton kind="filled" label="Make a link" style={{ flex: 1 }} onPress={() => router.push("/settings")} />
        ) : null}
        <PsstButton kind="outline" label={made ? "Done" : "Not now"} style={{ flex: 1 }} onPress={dismiss} />
      </View>
    </SoftCard>
  );
}
