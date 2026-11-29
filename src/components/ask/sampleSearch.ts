import { dateLabel, isDeadline } from "../rooms/format";

// Sample mode's Ask: answers any question from the sample screenshots' own readings, in the browser, with no
// model and no network. Pure, so every suggested question is tested against it (sampleSearch.test.ts).

export type SampleRow = { id: string; room: string; title: string; summary: string; text: string; reason: string };

const STOP = new Set(
  "a an the and or of to in on at for from by with about is are was were be been it its this that these those my me i you your our we what whats when where which who how much many does do did can could should would will there here any some please tell show find get got say said".split(
    " ",
  ),
);

// A few words people use for what the readings call something else.
const ALSO: Record<string, string[]> = {
  flight: ["boarding", "flies", "skyloom"],
  fly: ["boarding", "flies", "skyloom"],
  class: ["pottery", "workshop"],
  plane: ["boarding", "flies"],
  wifi: ["network", "password"],
  password: ["wifi", "network"],
  dentist: ["dental"],
  recipe: ["pasta", "miso"],
  cafe: ["coffee"],
  coffee: ["latte", "cafe"],
  rent: ["split"],
  owe: ["split", "half"],
  bill: ["due", "energy"],
  book: ["recommends", "cartographer"],
  party: ["address"],
  concert: ["ticket"],
  workout: ["workouts", "strength"],
};

export function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/wi-?fi/g, "wifi")
    .split(/[^a-z0-9$.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w))
    .filter((w) => w.length > 1 && !STOP.has(w));
}

// The best-matching sample screenshot, or null when nothing in the question appears in any reading.
export function searchSamples(question: string, rows: readonly SampleRow[]): SampleRow | null {
  const asked = words(question);
  if (asked.length === 0) return null;
  const terms = new Set(asked.flatMap((w) => [w, ...(ALSO[w] ?? [])]));
  let best: { row: SampleRow; score: number } | null = null;
  for (const row of rows) {
    if (row.room === "unsorted") continue;
    const title = new Set(words(row.title));
    const body = new Set(words(`${row.summary} ${row.text} ${row.reason}`));
    let score = 0;
    for (const t of terms) score += title.has(t) ? 3 : body.has(t) ? 1 : 0;
    if (score > (best?.score ?? 0)) best = { row, score };
  }
  return best && best.score >= 2 ? best.row : null;
}

// The answer is the reading itself. A chat's exact words matter (a password, an address), so they are quoted.
export function sampleAnswerText(row: SampleRow): string {
  if (row.room !== "chats") return row.summary;
  const said = row.text.length > 160 ? `${row.text.slice(0, 157)}…` : row.text;
  return `${row.summary} It says: “${said}”`;
}

// Mom's pizza text is the scripted reply flow's own screenshot, not one of the 24 samples, so the search can't find it;
// Today shows "Mom asked about pizza", so a question about it answers with that text and opens the draft (QA-3 #12).
export function isMomPizzaQuestion(question: string): boolean {
  return words(question).some((w) => w === "pizza" || w === "mom");
}

// The same for the scripted NW 88 delay on Today: "is my flight delayed?" means that flight, not the Skyloom pass.
export function isFlightDelayQuestion(question: string): boolean {
  const w = words(question);
  const delay = w.some((x) => x === "delay" || x === "delayed" || x === "late" || x === "running");
  const flight = w.some((x) => x === "flight" || x === "fly" || x === "plane" || x === "nw");
  // The Skyloom pass is its own screenshot: "is my Skyloom flight late?" is about that one.
  if (w.some((x) => x === "skyloom" || x === "sl")) return false;
  return (delay && flight) || w.some((x) => x === "88" || x === "nw88" || x === "lisbon" || x === "261" || x === "compensation");
}

export const NOT_IN_SAMPLES = "That isn't in these sample screenshots. Try one of these:";

// "What's due this week?" asks about many screenshots at once, so it isn't a search: it lists the sample's deadlines
// within 7 days of the sample day, soonest first (docs/QA-3.md #12). Null when the question isn't that.
const DUE_QUESTION = /\b(due|deadlines?|coming up)\b.*\b(week|soon|next|days?)\b|\b(this|next) week\b.*\b(due|deadlines?|have)\b/i;
export function dueThisWeek(question: string, rows: readonly { id: string; title: string; dates: { when: string; what: string; confident: boolean }[] }[], sampleDay = "2026-11-15") {
  if (!DUE_QUESTION.test(question)) return null;
  const start = Date.parse(`${sampleDay}T00:00:00Z`);
  const items = rows
    .flatMap((r) => r.dates.filter((d) => d.confident && isDeadline(d.what)).map((d) => ({ id: r.id, title: r.title, when: d.when, what: d.what })))
    .filter((d) => {
      const day = Date.parse(`${d.when.slice(0, 10)}T00:00:00Z`);
      return day >= start && day < start + 7 * 86400000;
    })
    .sort((a, b) => a.when.localeCompare(b.when));
  if (items.length === 0) return null;
  return { items, answer: `Due this week:\n${items.map((d) => `• ${d.what}, ${dateLabel(d.when)}`).join("\n")}` };
}
