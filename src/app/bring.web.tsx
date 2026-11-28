import { useConvexAuth, useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../convex/_generated/api";
import { Footnote, Headline, KeeperRow, Lead, Page } from "@/components/onboarding/page";
import { PsstButton, SoftCard, text, usePalette } from "@/design/psst";
import { useImportStarted } from "@/lib/import-started";
import { queuePicked, readPicked, type PickedFile } from "@/lib/web-import";
import { planPicked, whenLabel } from "@/lib/web-import-plan";
import { isDesktop, isIPhoneLike, isStandalone } from "@/lib/web-env";
import { takeSharedFiles } from "@/lib/shared-files";
import * as kv from "@/lib/kv";

// Choose screenshots, the web's way in (docs/SPEC.md, "First run: real mode"). There is no Screenshots album on the
// web, so the person picks them. On iPhone Safari it first suggests Add to Home Screen, because a home-screen app
// may not share Safari's storage, and Safari may clear a site's storage after a week away (docs/PSYCH-RESEARCH.md F1).

// shortcut: the first-import allowance before an account exists is the server's default (SHOTS_FIRST_IMPORT_CAP);
// the server still enforces its own number. Read it from the server if the default ever changes per deployment.
const FIRST_IMPORT = 150;
const HOME_HINT_KEY = "shots.homeHintSeen";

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
  const { started, markStarted } = useImportStarted();
  const askHome = isIPhoneLike() && !isStandalone();
  const [step, setStep] = useState<"home" | "choose" | null>(askHome ? null : "choose");
  const [opening, setOpening] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (!askHome) return;
    kv.getItemAsync(HOME_HINT_KEY)
      .then((seen) => setStep(seen === "1" ? "choose" : "home"))
      .catch(() => setStep("choose"));
  }, [askHome]);

  // remaining: null means no cap. Before an account exists it is the first-import allowance.
  const remaining = !isAuthenticated ? FIRST_IMPORT : info === undefined ? undefined : (info.remaining ?? info.limit ?? null);
  const resetsAt = info?.resetsAt ?? null;

  const take = useCallback(
    async (files: Iterable<File>) => {
      setOpening(false);
      const picked = await readPicked(files);
      if (picked.length === 0) return;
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
    if (step !== "choose") return;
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
  }, [step, take]);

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
    // Marking the import as started makes the app create the account; the import screen and the upload wait for it
    // (whenAuthReady in sync.web.ts).
    await markStarted();
    router.replace("/import");
  }

  function skipHome() {
    void kv.setItemAsync(HOME_HINT_KEY, "1").catch(() => undefined);
    setStep("choose");
  }

  if (step === null) return <Page>{null}</Page>;

  if (step === "home")
    return (
      <Page
        footer={
          <View style={{ gap: 8, paddingTop: 8 }}>
            <PsstButton kind="outline" label="Continue in Safari" onPress={skipHome} />
          </View>
        }
      >
        <View style={{ flexGrow: 1, paddingTop: 24, gap: 20 }}>
          <KeeperRow muted size={56} />
          <Headline>Add Shots to your Home Screen first.</Headline>
          <Lead>So your screenshots stay with you. Safari can clear a site&apos;s data after a week away; a Home Screen app keeps its own.</Lead>
          <SoftCard>
            <View style={{ gap: 10 }}>
              <Text style={[text.bodyBold, { color: p.ink }]}>1. Tap Share in Safari&apos;s toolbar (you may find it under •••).</Text>
              <Text style={[text.bodyBold, { color: p.ink }]}>2. Tap Add to Home Screen, then Add.</Text>
              <Text style={[text.bodyBold, { color: p.ink }]}>3. Open Shots from your Home Screen.</Text>
            </View>
          </SoftCard>
        </View>
      </Page>
    );

  const capLine =
    remaining === undefined
      ? " "
      : remaining === null
        ? "No limit on how many. We skip ones already added."
        : !isAuthenticated || !started
          ? `Up to ${remaining} now, newest first, then 20 a day.`
          : remaining > 0
            ? `You can add ${remaining} more now, newest first. We skip ones already added.`
            : `You've added all you can for now.${resetsAt ? ` You can add more after ${whenLabel(resetsAt, now)}.` : ""}`;
  const full = remaining === 0;

  if (plan)
    return (
      <Page
        footer={
          <View style={{ gap: 8, paddingTop: 8 }}>
            <PsstButton kind="filled" label={plan.keep.length === 1 ? "Read 1 screenshot" : `Read ${plan.keep.length} screenshots`} onPress={bringIn} disabled={plan.keep.length === 0} />
            <PsstButton kind="text" label="Choose again" onPress={() => setPlan(null)} />
          </View>
        }
      >
        <View style={{ flexGrow: 1, paddingTop: 24, gap: 16 }}>
          <KeeperRow muted size={56} />
          <Headline>{plan.keep.length === 1 ? "1 screenshot chosen." : `${plan.keep.length} screenshots chosen.`}</Headline>
          {plan.leftOut > 0 ? (
            <Lead>
              {`${plan.leftOut === 1 ? "1 older one was" : `${plan.leftOut} older ones were`} left out because of today's limit${plan.leftOutRange ? `, from ${plan.leftOutRange}` : ""}. Choose ${plan.leftOut === 1 ? "it" : "them"} again after ${whenLabel(resetsAt ?? now + DAY_MS, now)}.`}
            </Lead>
          ) : null}
          <Lead>The keepers read them in about a minute and file each one into a room. You can look around while they work.</Lead>
        </View>
      </Page>
    );

  return (
    <Page
      footer={
        <View style={{ gap: 8, paddingTop: 8 }}>
          {opening ? <Footnote>Your phone may pause for a few seconds after you choose many.</Footnote> : null}
          <PsstButton kind="filled" label={opening ? "Opening your photos…" : "Choose screenshots"} onPress={openPicker} disabled={full} />
        </View>
      }
    >
      <View style={{ flexGrow: 1, paddingTop: 24, gap: 16 }}>
        <KeeperRow muted size={56} />
        <Headline>{isStandalone() && !started ? "You're set. Now choose your screenshots." : "Choose your screenshots."}</Headline>
        <Lead>We read only the screenshots you choose.</Lead>
        <Text style={[text.body, { color: p.ink }]}>{capLine}</Text>
        {info?.globalPaused ? (
          <Text style={[text.body, { color: p.ink }]}>{`Shots has read all it can for today. Screenshots you choose now will wait and be read after ${whenLabel(nextUtcMidnight(now), now)}.`}</Text>
        ) : null}
        {isIPhoneLike() ? <Text style={[text.caption, { color: p.ink2 }]}>In the picker, tap Collections or Albums, then Screenshots.</Text> : null}
        {isDesktop() ? <Text style={[text.caption, { color: p.ink2 }]}>You can also drop screenshots on this page, or paste one.</Text> : null}
        <View style={{ borderTopWidth: 1, borderColor: p.hair, paddingTop: 12, gap: 4 }}>
          <Text style={[text.caption, { color: p.ink2 }]}>Screenshots are sent to our server and an AI model to be read.</Text>
          <Text style={[text.caption, { color: p.ink2 }]}>We don&apos;t sell your data.</Text>
          <Text style={[text.caption, { color: p.ink2 }]}>Delete everything anytime.</Text>
        </View>
      </View>
    </Page>
  );
}
