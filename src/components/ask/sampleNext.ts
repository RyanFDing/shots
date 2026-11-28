import manifest from "../../../demo-screenshots/manifest.json";
import { whenLabel } from "../remind/plan";

// Sample answers for the generic "Ask next" chips (askNext.ts) about one sample screenshot, read from its own
// manifest entry, so every chip the sample offers has an answer (docs/QA-2.md #2). Pure: sampleNext.test.ts runs them all.

type Item = { file: string; title: string; summary: string; text: string; dates: { when: string; what: string; confident: boolean }[] };
const ITEMS = manifest as Item[];

// Sample ids are "demo-08" (rooms, Ask) or "08-wifi-chat" (the flyer fixture).
const itemFor = (shotId: string) => {
  const n = shotId.match(/^demo-(\d{2})$/)?.[1] ?? shotId.match(/^(\d{2})-/)?.[1];
  return n ? ITEMS.find((i) => i.file.startsWith(`png/${n}-`)) : undefined;
};

const AMOUNT = /[$€£]\s?\d[\d,]*(?:\.\d{2})?/g;

// The amount on a sample screenshot when it shows exactly one, else the last one (a total is usually last).
export function sampleAmount(shotId: string): string | null {
  const found = itemFor(shotId)?.text.match(AMOUNT);
  return found && found.length > 0 ? found[found.length - 1]! : null;
}

export function sampleNextAnswer(question: string, shotId: string): string | null {
  const item = itemFor(shotId);
  if (!item) return null;
  const q = question.trim().toLowerCase();
  if (q === "what else does it say?") return `It says: “${item.text.length > 240 ? `${item.text.slice(0, 237).trimEnd()}…` : item.text}”`;
  if (q === "how much is it?") {
    const amount = sampleAmount(shotId);
    return amount ? `${amount}, as the screenshot shows it.` : null;
  }
  const when = q.match(/^when is (.+)\?$/)?.[1];
  if (when) {
    const d = item.dates.find((x) => x.confident && x.what.trim().toLowerCase() === when.trim());
    return d ? `${d.what} ${whenLabel(d.when)}.` : null;
  }
  return null;
}
