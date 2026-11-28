import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../../convex/_generated/api";
import { ActionRow, Footer, Group, SectionLabel } from "@/components/settings/rows";
import { fonts, PsstButton, SoftCard, text, usePalette } from "@/design/psst";
import { useDeleteEverything } from "@/lib/delete-everything";
import { recoveryLink } from "@/lib/recovery-link";
import { leaveSampleMode, NO_BACKEND, SAMPLE_MODE } from "@/lib/sample-mode";
import { siriAddress } from "@/lib/siri";

// Settings on the web. The iPhone's settings.tsx is about the Photos permission, notifications and automatic
// reading, none of which the web has. Here: choose more, keep a way back to your library, send from an iPhone
// Shortcut, delete everything.

const PRIVACY_LINES = [
  "We read only the screenshots you choose.",
  "Screenshots are sent to our server and an AI model to be read.",
  "We don't sell your data.",
  "Delete everything anytime.",
];

const BASE = (process.env.EXPO_BASE_URL ?? "").replace(/\/+$/, "");
const UPLOAD_ADDRESS = siriAddress(process.env.EXPO_PUBLIC_CONVEX_URL, process.env.EXPO_PUBLIC_CONVEX_SITE_URL)?.replace(/\/siri\/ask$/, "/upload") ?? null;

async function copy(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

function Secret({ label, value, note }: { label: string; value: string; note: string }) {
  const pal = usePalette();
  const [copied, setCopied] = useState<boolean | null>(null);
  return (
    <SoftCard style={{ gap: 8, marginTop: 8 }}>
      <Text style={[text.caption, { fontFamily: fonts.uiBold, color: pal.ink2 }]}>{label}</Text>
      <Text selectable style={[text.body, { color: pal.ink }]}>
        {value}
      </Text>
      <PsstButton kind="outline" label={copied ? "Copied" : "Copy"} onPress={async () => setCopied(await copy(value))} />
      <Text style={[text.caption, { color: pal.ink2 }]}>{copied === false ? "Couldn't copy. Select the text and copy it yourself." : note}</Text>
    </SoftCard>
  );
}

function Close() {
  const pal = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace("/today"))} hitSlop={6}>
      <Text style={[text.bodyBold, { color: pal.ink }]}>Done</Text>
    </Pressable>
  );
}

function RealSettings() {
  const pal = usePalette();
  const recovery = useQuery(api.recovery.status, {});
  const makeRecovery = useAction(api.recovery.create);
  const signOutOthers = useMutation(api.recovery.signOutOthers);
  const shortcut = useQuery(api.siri.status, {});
  const makeKey = useAction(api.siri.enable);
  const turnOffKey = useMutation(api.siri.disable);
  const info = useQuery(api.sync.importInfo, {});
  const deleteEverything = useDeleteEverything();
  const [link, setLink] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(name: string, fn: () => Promise<void>) {
    setBusy(name);
    setMessage(null);
    try {
      await fn();
    } catch {
      setMessage("That didn't work. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  const newLink = () =>
    run("link", async () => {
      const { code } = await makeRecovery({});
      setLink(recoveryLink(location.origin, BASE, code));
    });

  const others = recovery?.otherDevices ?? 0;
  const confirmSignOut = () => {
    if (!window.confirm("Sign out your other devices? Your link stops working. A device that has Shots open may keep showing it for up to an hour. This device stays signed in.")) return;
    void run("signout", async () => {
      await signOutOthers({});
      setLink(null);
      setMessage("Your other devices are signed out. One that has Shots open may keep showing your screenshots for up to an hour.");
    });
  };

  const confirmDelete = () => {
    if (!window.confirm("Delete everything? This removes every screenshot, reminder and answer from Shots and our server. Your photos stay where they are.")) return;
    void run("delete", async () => {
      const { deleted } = await deleteEverything();
      setMessage(deleted ? "Everything was deleted." : "Nothing was deleted. Check your connection and try again.");
    });
  };

  const left =
    info === undefined ? undefined : info.globalPaused ? "Shots has read all it can for today. More can be read after the day resets." : info.remaining === null ? "No limit." : `You can add ${info.remaining} more now.`;

  return (
    <>
      <View style={{ gap: 8 }}>
        <SectionLabel>Your screenshots</SectionLabel>
        <Group>
          <ActionRow first title="Choose more screenshots" detail={left} onPress={() => router.push("/bring")} />
        </Group>
      </View>

      <View style={{ gap: 8 }}>
        <SectionLabel>Open Shots on another device</SectionLabel>
        <Group>
          <ActionRow
            first
            title={recovery?.exists ? "Make a new link" : "Make a link"}
            detail="Open it on another phone or computer, or here after clearing your browser, to get this same library."
            onPress={newLink}
            disabled={busy === "link"}
            chevron={false}
          />
          {others > 0 ? (
            <ActionRow
              title="Sign out other devices"
              detail={others === 1 ? "1 other device is signed in to this library." : `${others} other devices are signed in to this library.`}
              tone="danger"
              onPress={confirmSignOut}
              disabled={busy === "signout"}
              chevron={false}
            />
          ) : null}
        </Group>
        <Footer>Only your newest link works. Making a new one turns the old one off. Each link works once. Treat it like a password.</Footer>
        {link ? <Secret label="Your link" value={link} note="Whoever opens this link first gets your screenshots on their device and stays signed in until you sign other devices out. Don't send it to anyone you don't trust. It is shown only now." /> : null}
      </View>

      <View style={{ gap: 8 }}>
        <SectionLabel>Send screenshots from your iPhone</SectionLabel>
        <Group>
          <ActionRow
            first
            title={shortcut?.on ? "Make a new Shortcut key" : "Make a Shortcut key"}
            detail="An Apple Shortcut can send new screenshots to Shots without opening this page. The same key lets a Shortcut ask Shots a question."
            onPress={() => void run("key", async () => setKey((await makeKey({})).key))}
            disabled={busy === "key"}
            chevron={false}
          />
          {shortcut?.on ? <ActionRow title="Turn the key off" tone="danger" onPress={() => void run("key", async () => { await turnOffKey({}); setKey(null); })} chevron={false} /> : null}
        </Group>
        {key ? <Secret label="Your Shortcut key" value={key} note="Paste it into the Shortcut. It is shown only now; making a new one turns this one off." /> : null}
        {key && UPLOAD_ADDRESS ? <Secret label="Send address" value={UPLOAD_ADDRESS} note="The Shortcut posts each screenshot here, with the key." /> : null}
      </View>

      <Group>
        <ActionRow first title="Delete everything" tone="danger" onPress={confirmDelete} disabled={busy === "delete"} />
      </Group>
      {message ? <Text style={[text.body, { color: pal.ink }]}>{message}</Text> : null}
    </>
  );
}

export default function SettingsWeb() {
  const pal = usePalette();
  const { isAuthenticated } = useConvexAuth();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: pal.paper }} contentContainerStyle={{ padding: 20, paddingTop: 28, paddingBottom: 48, gap: 24, width: "100%", maxWidth: 640, alignSelf: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <Text accessibilityRole="header" style={[text.headline, { flex: 1, color: pal.ink }]}>
          Settings
        </Text>
        <Close />
      </View>

      {SAMPLE_MODE ? (
        <SoftCard style={{ gap: 10 }}>
          <Text style={[text.bodyBold, { color: pal.ink }]}>You&apos;re looking at sample screenshots.</Text>
          <Text style={[text.body, { color: pal.ink2 }]}>Nothing here is yours, and nothing you do here is saved to an account.</Text>
          {NO_BACKEND ? null : <PsstButton kind="filled" label="Use my own screenshots" onPress={leaveSampleMode} />}
        </SoftCard>
      ) : isAuthenticated ? (
        <RealSettings />
      ) : (
        <Text style={[text.body, { color: pal.ink2 }]}>Choose some screenshots first, and your settings show up here.</Text>
      )}

      <View style={{ gap: 8 }}>
        <SectionLabel>Privacy</SectionLabel>
        <SoftCard style={{ gap: 8 }}>
          {PRIVACY_LINES.map((line) => (
            <Text key={line} style={[text.body, { color: pal.ink2 }]}>
              {line}
            </Text>
          ))}
        </SoftCard>
      </View>

      <View style={{ gap: 8 }}>
        <SectionLabel>More</SectionLabel>
        <Group>
          <ActionRow first title="About Shots" onPress={() => router.push("/about")} />
        </Group>
      </View>
    </ScrollView>
  );
}
