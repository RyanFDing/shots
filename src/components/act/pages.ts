import type { ActScenario, ActStep } from "@/lib/act/types";
import { SAMPLE_MODE } from "../../lib/sample-mode";

export type ReminderStep = Extract<ActStep, { kind: "move-reminder" | "set-reminder" }>;

export const isReminderStep = (s: ActStep): s is ReminderStep => s.kind === "move-reminder" || s.kind === "set-reminder";

// Did-on-its-own copy for the reversible reminder steps. Demo only: no real reminder is created or moved.
export function reminderCopy(step: ReminderStep, keeperName: string) {
  const label = step.label ?? "reminder";
  if (step.kind === "move-reminder")
    return {
      done: `${keeperName} moved your ${label} from ${step.from} to ${step.to}.`,
      reverted: `Your ${label} is back at ${step.from}.`,
      undo: `Undo · back to ${step.from}`,
      redo: `Move it to ${step.to}`,
      undoHint: `Undo. Put the ${label} back to ${step.from}`,
    };
  return {
    done: `${keeperName} set a ${label} for ${step.when}.`,
    reverted: `The ${label} for ${step.when} is off.`,
    undo: "Undo",
    redo: "Set it again",
    undoHint: `Undo. Turn off the ${label} for ${step.when}`,
  };
}

export function nextLabel(next?: ActStep) {
  if (!next) return "Next";
  if (next.kind === "draft-message") return `Next: text to ${next.to.split(" (")[0]}`;
  if (next.kind === "email-draft") return "Next: email";
  if (next.kind === "order") return "Next: set up the order";
  if (next.kind === "calendar") return "Next: calendar event";
  return "Next";
}

export type ActPage =
  | { kind: "move"; step: number }
  | { kind: "edit"; step: number }
  | { kind: "confirm"; step: number; final: boolean }
  | { kind: "done" };

export function buildPages(steps: ActStep[]): ActPage[] {
  const last = steps.reduce((n, s, i) => (isReminderStep(s) ? n : i), -1);
  const pages: ActPage[] = [];
  steps.forEach((s, i) => {
    if (isReminderStep(s)) return void pages.push({ kind: "move", step: i });
    if (s.kind !== "order") pages.push({ kind: "edit", step: i });
    pages.push({ kind: "confirm", step: i, final: i === last });
  });
  pages.push({ kind: "done" });
  return pages;
}

export function confirmFor(scenario: ActScenario, step: ActStep, final: boolean) {
  if (final) return scenario.confirm;
  // The confirm under "Message, exactly as it will go" names what the person is doing, not "draft" again
  // (launch/reviews/1500-review.md minor 6). Never "Send": in the sample nothing is sent, and the note after says so.
  // In the web sample nothing opens, so the button says what it does there (docs/PSYCH-REVIEW-AFTERNOON.md).
  if (step.kind === "draft-message") return { title: `Reply to ${step.to}?`, lines: [], button: SAMPLE_MODE ? "Show the sample reply" : `Reply to ${step.to}` };
  return scenario.confirm;
}

const firstName = (to: string) => to.split(" (")[0];

export const lastAction = (steps: ActStep[]) => steps.filter((s) => !isReminderStep(s)).pop();

// What a finished step reads like on the fixture (demo) world: product copy, no tutorial scaffolding.
export function stepDone(step: ActStep) {
  if (step.kind === "draft-message") return `Sent to ${firstName(step.to)}.`;
  if (step.kind === "order") return `Order placed · ${step.total}`;
  if (step.kind === "calendar") return "Added to your calendar.";
  if (step.kind === "email-draft") return "Email ready to send.";
  return "Done.";
}

// Per scenario, not global: with fixtures on, a detected (real:) act still gets the honest copy.
export const isFixtureAct = (scenario: ActScenario, fixtures: boolean) => fixtures && !scenario.id.startsWith("real:");

// How a detected act ends. Nothing is sent, added or bought, and the copy says so plainly.
// On iPhone these are connected (src/lib/act/effects.ts), so this end means it couldn't happen on this phone:
// calendar access is off, or no app is set up to open the draft. "Not connected" would read as a missing feature.
export function realEnd(step: ActStep | undefined) {
  const ios = process.env.EXPO_OS === "ios";
  if (step?.kind === "calendar")
    return { title: "Nothing was added.", body: ios ? "Shots couldn't add this to your calendar. Calendar access may be off for Shots in the Settings app, or the date couldn't be read." : "Adding to your calendar isn't connected in this version." };
  return { title: "Nothing was sent.", body: ios ? "This iPhone has no app set up to open the draft. Set up Mail or Messages, then try again." : "Sending isn't connected in this version." };
}

// On the public web sample, a finished flow says what would have happened, never that it did (HANDOFF rule 8;
// docs/QA.md): the banner at the top is too easy to miss at the moment something seems to be sent or paid.
export function sampleDone(step: ActStep | undefined) {
  if (step?.kind === "draft-message") return `Sample: Messages would open with this reply for ${firstName(step.to)}. Nothing was sent.`;
  if (step?.kind === "order") return "Sample: this is how ordering would look. Nothing was ordered or paid.";
  if (step?.kind === "calendar") return "Sample: nothing was added to your calendar.";
  return "Sample: Mail would open with this draft. Nothing was sent.";
}

// The one place that decides how an act ends. Real and detected acts never claim anything happened.
export function doneLine(scenario: ActScenario, step: ActStep | undefined, fixtures: boolean, sample = false) {
  if (!fixtures) return scenario.done;
  if (sample) return sampleDone(step);
  return scenario.doneFixture ?? (step ? stepDone(step) : scenario.done);
}

export const realLine = (step: ActStep) => (step.kind === "calendar" ? "Shots can't add this to your calendar yet." : "Shots can't send this yet.");

export function demoLine(step: ActStep, tense: "will" | "was") {
  const what = step.kind === "order" ? "ordered or charged" : step.kind === "calendar" ? "added to your calendar" : "sent";
  return `Demo: nothing ${tense === "will" ? "will be" : "was"} ${what}.`;
}

const cents = (s: string) => Math.round(parseFloat(s.replace(/[^0-9.]/g, "")) * 100);
export const itemsSum = (items: { price: string }[]) => items.reduce((n, i) => n + cents(i.price), 0);
export const totalCents = cents;
