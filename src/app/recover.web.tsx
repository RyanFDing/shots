import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "../../convex/_generated/api";
import { Footnote, Headline, KeeperRow, Lead, Page } from "@/components/onboarding/page";
import { fonts, PsstButton, text, usePalette } from "@/design/psst";
import { markImportStarted, useImportStarted } from "@/lib/import-started";
import { codeFromLink } from "@/lib/recovery-link";

// Opens Shots on this browser with the library of the person who made the link (Settings → Open Shots on another
// device). The code rides in the address after #, which browsers never send to a server. One use per link.

export default function RecoverWeb() {
  const p = usePalette();
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const removeAll = useMutation(api.shots.removeAll);
  const { started } = useImportStarted();
  const [fromAddress] = useState(() => {
    if (typeof location === "undefined") return "";
    const code = codeFromLink(location.href);
    // Take the code out of the address bar and history at once; it lives only in this page's memory now.
    if (code) history.replaceState(null, "", location.pathname);
    return code;
  });
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const code = fromAddress || codeFromLink(pasted);
  // This browser already has its own library: say what switching means before doing it.
  const hasOwn = isAuthenticated && started === true;

  async function open(deleteOwnFirst = false) {
    if (!code) return;
    setBusy(true);
    setError(null);
    try {
      // The library this browser leaves behind can't be reached again without its own link, so offer to delete it
      // first (docs/SECURITY.md M7).
      if (deleteOwnFirst) await removeAll({});
      await signIn("recovery", { code });
      await markImportStarted();
      router.replace("/today");
    } catch (e) {
      // The server's sentence comes as ConvexError data; production hides plain error messages.
      const data = (e as { data?: unknown } | null)?.data;
      const message = typeof data === "string" ? data : e instanceof Error ? e.message : "";
      // Only the server's own sentences blame the link; anything else is a connection problem.
      setError(
        message.includes("Too many tries")
          ? "Too many tries. Wait a minute and try again."
          : message.includes("already been used or replaced")
            ? "This link has already been used or replaced. On the device that has your screenshots, open Settings and make a new link."
            : "Couldn't reach Shots. Check your connection and try again. The link still works.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      footer={
        <View style={{ gap: 8, paddingTop: 8 }}>
          <PsstButton kind="filled" label={busy ? "Opening…" : "Open my screenshots"} onPress={() => void open()} disabled={!code || busy} />
          {hasOwn ? <PsstButton kind="outline" label="Delete this browser's library, then open" onPress={() => void open(true)} disabled={!code || busy} /> : null}
          <PsstButton kind="text" label="Not now" onPress={() => router.replace("/")} />
        </View>
      }
    >
      <View style={{ flexGrow: 1, paddingTop: 24, gap: 16 }}>
        <KeeperRow muted size={56} />
        <Headline>Open your Shots here.</Headline>
        <Lead>Your screenshots, rooms and answers open on this browser. Each link works once.</Lead>
        {hasOwn ? (
          <Text style={[text.body, { color: p.ink }]}>
            This browser already has a Shots library. Opening the link switches to the one in the link. To come back to this one later, first make a link for it in Settings, or delete it before you switch.
          </Text>
        ) : null}
        {fromAddress ? null : (
          <View style={{ gap: 6 }}>
            <Text style={[text.bodyBold, { color: p.ink }]}>Paste your link</Text>
            <TextInput
              value={pasted}
              onChangeText={setPasted}
              placeholder="https://…/recover#…"
              placeholderTextColor={p.ink3}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Your Shots link"
              style={{ fontFamily: fonts.ui, fontSize: 16, color: p.ink, borderWidth: 1, borderColor: p.hair2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12 }}
            />
          </View>
        )}
        {error ? <Text style={[text.body, { color: p.danger }]}>{error}</Text> : null}
        <Footnote>Only the newest link from your other device works.</Footnote>
      </View>
    </Page>
  );
}
