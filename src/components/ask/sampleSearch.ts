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
  plane: ["boarding", "flies"],
  wifi: ["network", "password"],
  password: ["wifi", "network"],
  dentist: ["dental"],
  recipe: ["pasta", "miso"],
  cafe: ["coffee"],
  coffee: ["latte", "cafe"],
  rent: ["split"],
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

export const NOT_IN_SAMPLES = "That's not in these sample screenshots. Try one of these:";
