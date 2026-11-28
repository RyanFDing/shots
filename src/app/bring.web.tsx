import { useConvexAuth, useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../convex/_generated/api";
import { Footnote, Headline, KeeperRow, Lead, Page } from "@/components/onboarding/page";
import { PrivacyLines } from "@/components/PrivacyLines";
import { PsstButton, text, usePalette } from "@/design/psst";
import { getPickPending, setPickPending, useImportStarted } from "@/lib/import-started";
import { queuedCount, queuePicked, readPicked, type PickedFile } from "@/lib/web-import";
import { planPicked, whenLabel } from "@/lib/web-import-plan";
import { isDesktop, isIPhoneLike, isStandalone } from "@/lib/web-env";
import { useEscapeClose } from "@/lib/useEscapeClose";
import { takeSharedFiles } from "@/lib/shared-files";

// The hand-over screen (docs/PRO-BAR.md, "What the plan was missing"): the privacy lines, how many they can bring in,
// the picker hint, then the picker. There is no Screenshots album on the web, so the person picks a few they saved
// for a reason. Add to Home Screen is suggested after the first read instead (Today, WayBack.web.tsx; fix B2).

// shortcut: the first-import allowance before an account exists is the server's default (SHOTS_FIRST_IMPORT_CAP);
// the server still enforces its own number. Read it from the server if the default ever changes per deployment.
const FIRST_IMPORT = 150;

type Plan = { keep: PickedFile[]; leftOut: number; leftOutRange: string | null };

// A person's allowance window is 24 hours from their first import in it (convex/lib/importPlan.ts).
const DAY_MS = 24 * 60 * 60 * 1000;

// The deployment's daily reading budget resets at UTC midnight (convex/extract.ts).
const nextUtcMidnight = (now: number) => {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
};

const shortDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function BringWeb() {
  const p = usePalette();
  const { isAuthenticated } = useConvexAuth();
  const info = useQuery(api.sync.importInfo, isAuthenticated ? {} : "skip") as
    | { limit: number | null; remaining?: number | null; resetsAt?: number | null; globalPaused?: boolean }
    | undefined;
  // Public: it says whether the whole deployment is paused, so a new person is told before they choose anything.
  const globalStatus = useQuery(api.sync.globalStatus, {});
  const { started, markStarted } = useImportStarted();
  const [opening, setOpening] = useState(false);
  useEscapeClose(() => (opening ? undefined : router.canGoBack() ? router.back() : router.replace("/")));
  const [plan, setPlan] = useState<Plan | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  // The queue lives in memory, so a pick still flagged as pending with nothing queued was lost when the tab closed.
  const [lostPick, setLostPick] = useState(false);
  useEffect(() => {
    void getPickPending().then((pending) => setLostPick(pending && queuedCount() === 0));
  }, []);

  // remaining: null means no cap. Before an account exists it is the first-import allowance.
  const remaining = !isAuthenticated ? FIRST_IMPORT : info === undefined ? undefined : (info.remaining ?? info.limit ?? null);
  const resetsAt = info?.resetsAt ?? null;

  const take = useCallback(
    async (files: Iterable<File>) => {
      setOpening(false);
      const list = Array.from(files);
      const picked = await readPicked(list);
      if (picked.length === 0) {
        if (list.length > 0) setNote(list.length === 1 ? "That wasn't an image. Choose screenshots." : "Those weren't images. Choose screenshots.");
        return;
      }
      setNote(null);
      setLostPick(false);
      const { keep, leftOut } = planPicked(picked, remaining === undefined ? FIRST_IMPORT : remaining);
      const left = [...picked].sort((a, b) => b.modified - a.modified).slice(keep.length);
      const leftOutRange = left.length > 0 ? `${shortDate(left[left.length - 1].modified)} to ${shortDate(left[0].modified)}` : null;
      setPlan({ keep, leftOut, leftOutRange });
    },
    [remaining],
  );

  // Android "Share → Shots": the service worker kept the shared images and opened this page with ?shared=1.
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  useEffect(() => {
    if (shared !== "1" || remaining === undefined) return;
    void takeSharedFiles().then((files) => (files.length > 0 ? take(files) : undefined));
  }, [shared, remaining, take]);

  // Desktop: drop files anywhere on the page, or paste a copied screenshot.
  useEffect(() => {
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.files.length) void take(Array.from(e.dataTransfer.files));
    };
    const paste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) void take(files);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, [take]);

  function openPicker() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.onchange = () => void take(Array.from(input.files ?? []));
    input.oncancel = () => setOpening(false);
    setOpening(true);
    input.click();
  }

  async function bringIn() {
    if (!plan || plan.keep.length === 0) return;
    queuePicked(plan.keep);
    await setPickPending(true);
    // Marking the import as started makes the app create the account; the import screen and the upload wait for it
    // (whenAuthReady in sync.web.ts).
    await markStarted();
    router.replace("/import");
  }

  const allowance =
    remaining === undefined || remaining === null
      ? null
      : remaining > 0
        ? // A large allowance next to "Pick 5" is a mixed message; it only shows once it is close to running out.
          remaining < 20
          ? `You can bring in ${remaining} more for now.`
          : null
        : `That's all for now. Your screenshots stay here and keep working.${resetsAt ? ` You can bring in more after ${whenLabel(resetsAt, now)}.` : ""}`;
  const full = remaining === 0;
  const standaloneNew = isStandalone() && !started;

  if (plan)
    return (
      <Page
        footer={
          <View style={{ gap: 8 }}>
            <PsstButton kind="filled" label={plan.keep.length === 1 ? "Read 1 screenshot" : `Read ${plan.keep.length} screenshots`} onPress={bringIn} disabled={plan.keep.length === 0} />
            <PsstButton kind="text" label="Choose again" onPress={() => setPlan(null)} />
          </View>
        }
      >
        <View style={{ gap: 16 }}>
          <KeeperRow size={48} />
          <Headline>{plan.keep.length === 1 ? "1 screenshot chosen." : `${plan.keep.length} screenshots chosen.`}</Headline>
          {plan.leftOut > 0 ? (
            <Lead>
              {`That's all ${plan.keep.length} for now. ${plan.leftOut} you picked won't be read${plan.leftOutRange ? ` (from ${plan.leftOutRange})` : ""}. You can bring them in after ${whenLabel(resetsAt ?? now + DAY_MS, now)}.`}
            </Lead>
          ) : null}
          <Lead>The keepers read them and file each one into a room. You can look around while they work.</Lead>
        </View>
      </Page>
    );

  return (
    <Page
      footer={
        <View style={{ gap: 12 }}>
          <PrivacyLines />
          {opening ? <Footnote>Your phone may pause for a few seconds after you choose many.</Footnote> : null}
          <PsstButton kind="filled" label={opening ? "Opening your photos…" : "Choose screenshots"} onPress={openPicker} disabled={full} />
          {/* A way out, as on Recover: back where they came from, or the start, which sends each person to the right place. */}
          {opening ? null : <PsstButton kind="text" label="Not now" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />}
        </View>
      }
    >
      <View style={{ gap: 16 }}>
        <KeeperRow size={48} />
        {standaloneNew ? (
          // Opened from the Home Screen with nothing here: the library may be in Safari, which this app can't see.
          <PsstButton kind="outline" label="Already started in Safari? Paste your link" onPress={() => router.push("/recover")} />
        ) : null}
        <Headline>{standaloneNew ? "You're set. Pick 5 screenshots you saved for a reason" : "Pick 5 screenshots you saved for a reason"}</Headline>
        <Lead>Ones with a date work best: a bill, a sign-up, a ticket for this week. Shots reads them and files each one into a room.</Lead>
        {allowance ? <Text style={[text.body, { color: p.ink }]}>{allowance}</Text> : null}
        {globalStatus?.paused ?? info?.globalPaused ? (
          <Text style={[text.body, { color: p.ink }]}>{`Shots has read all it can for today. Screenshots you choose now will be saved and read after ${whenLabel(globalStatus?.resetsAt ?? nextUtcMidnight(now), now)}.`}</Text>
        ) : null}
        {isIPhoneLike() ? <Text style={[text.body, { color: p.ink2 }]}>In the picker, Screenshots is under Albums or Collections.</Text> : null}
        {isDesktop() ? <Text style={[text.body, { color: p.ink2 }]}>You can also drop screenshots on this page, or paste one.</Text> : null}
        {lostPick && !note ? <Text style={[text.bodyBold, { color: p.ink }]}>{"Your last pick didn't finish uploading. Choose them again."}</Text> : null}
        {note ? (
          <Text accessibilityLiveRegion="polite" style={[text.bodyBold, { color: p.ink }]}>
            {note}
          </Text>
        ) : null}
      </View>
    </Page>
  );
}
