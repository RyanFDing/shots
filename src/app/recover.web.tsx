import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "../../convex/_generated/api";
import { Headline, KeeperRow, Lead, Page } from "@/components/onboarding/page";
import { fonts, PsstButton, text, textScale, usePalette } from "@/design/psst";
import { markImportStarted, useImportStarted } from "@/lib/import-started";
import { useEscapeClose } from "@/lib/useEscapeClose";
import { codeFromLink } from "@/lib/recovery-link";
import { leaveSampleModeForRecovery, NO_BACKEND, SAMPLE_MODE } from "@/lib/sample-mode";

// Opens Shots on this browser with the library of the person who made the link (Settings → Open Shots on another
// device). The code rides in the address after #, which browsers never send to a server. One use per link.

export default function RecoverWeb() {
  const p = usePalette();
  useEscapeClose(() => router.replace("/"));
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const removeAll = useMutation(api.shots.removeAll);
  const { started } = useImportStarted();
  const [fromAddress] = useState(() => {
    if (typeof location === "undefined") return "";
    const code = codeFromLink(location.href);
    // A browser in sample mode can't sign in. Leave it and reload to this same link; the address keeps the code.
    // A build with no backend stays in sample mode after a reload, so it would reload for ever: it only says so.
    if (code && SAMPLE_MODE && !NO_BACKEND) {
      leaveSampleModeForRecovery(code);
      return code;
    }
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
    if (
      deleteOwnFirst &&
      !window.confirm("Delete this browser's library, then open the link? This removes its screenshots, reminders and answers from Shots and our server. It can't be undone.")
    )
      return;
    setBusy(true);
    setError(null);
    let deleted = false;
    try {
      // The library this browser leaves behind can't be reached again without its own link, so offer to delete it
      // first (docs/SECURITY.md M7).
      if (deleteOwnFirst) {
        await removeAll({});
        deleted = true;
      }
      // A sign-in that never answers (no connection) ends after 20 seconds with the connection message.
      await Promise.race([signIn("recovery", { code }), new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 20_000))]);
      await markImportStarted();
      router.replace("/today");
    } catch (e) {
      // The server's sentence comes as ConvexError data; production hides plain error messages.
      const data = (e as { data?: unknown } | null)?.data;
      const message = typeof data === "string" ? data : e instanceof Error ? e.message : "";
      // Only the server's own sentences blame the link; anything else is a connection problem.
      setError(
        (deleted ? "This browser's library was deleted. " : "") +
          (message.includes("Too many tries")
            ? "Shots is busy with other links. Wait a minute and try again."
            : message.includes("already been used or replaced")
              ? "This link has already been used or replaced. On a device that has your screenshots, open Settings and make a new link. If no device is signed in, this library can't be reopened."
              : deleted
                ? "Couldn't open the link. Check your connection and try again."
                : "Couldn't reach Shots. Check your connection and try again. If it keeps failing, make a new link."),
      );
    } finally {
      setBusy(false);
    }
  }

  // Reloading out of sample mode: show nothing meanwhile.
  if (SAMPLE_MODE && !NO_BACKEND && fromAddress) return null;
  if (NO_BACKEND) {
    return (
      <Page footer={<PsstButton kind="text" label="Not now" onPress={() => router.replace("/")} />}>
        <View style={{ gap: 16 }}>
          <KeeperRow size={48} />
          <Headline>This copy of Shots can&apos;t open links.</Headline>
        </View>
      </Page>
    );
  }

  return (
    <Page
      footer={
        <View style={{ gap: 8 }}>
          <PsstButton kind="filled" label={busy ? "Opening…" : "Open my screenshots"} onPress={() => void open()} disabled={!code || busy} />
          {hasOwn ? <PsstButton kind="outline" danger label="Delete this browser's library, then open" onPress={() => void open(true)} disabled={!code || busy} /> : null}
          <PsstButton kind="text" label="Not now" onPress={() => router.replace("/")} />
        </View>
      }
    >
      <View style={{ gap: 16 }}>
        <KeeperRow size={48} />
        <Headline>Open your Shots here.</Headline>
        <Lead>Only open a link you made yourself. It opens that library on this browser, and whoever made the link can see what you add.</Lead>
        {hasOwn ? (
          <Text style={[text.body, { color: p.ink }]}>
            This browser already has a Shots library. Opening the link switches to the library in the link. This one stays on our server and you can&apos;t reach it again, unless you made a link for it first. To remove it, use Delete this browser&apos;s library.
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
              style={{ fontFamily: fonts.ui, fontSize: Math.round(16 * textScale), color: p.ink, borderWidth: 1, borderColor: p.hair2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12 }}
            />
          </View>
        )}
        {error ? <Text style={[text.body, { color: p.danger }]}>{error}</Text> : null}
        <Text style={[text.caption, { color: p.ink2 }]}>Only the newest link from your other device works.</Text>
      </View>
    </Page>
  );
}
