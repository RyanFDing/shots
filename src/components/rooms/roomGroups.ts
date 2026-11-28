import { daysFromToday, isDeadline, type Category } from "./format";

export type RoomGrouping = "due" | "week";
type Item = { takenAt: number; date?: string | null; dateWhat?: string | null };

// A date that records something already done (a purchase, a refund, a payment) is never "due", even today.
const RECORD = /\b(purchase[d]?|paid|payment received|completed|refund(ed)?|receipt|bought|charged|ordered)\b/i;
const isRecord = (i: Item) => !!i.dateWhat && RECORD.test(i.dateWhat) && !/\bdue\b/i.test(i.dateWhat);
export type RoomGroup<T> = { key: string; label: string; items: T[] };

// Deadlines and Money group by when they are due; Chats and Ideas by when they were taken. Unsorted and All keep the date lines.
export const groupingFor = (category: Category): RoomGrouping | undefined =>
  category === "deadlines" || category === "money" ? "due" : category === "chats" || category === "ideas" ? "week" : undefined;

const SOON_DAYS = 14; // shortcut: "Due soon" is a fixed two-week window ahead, tune when real use shows a better cut
const WEEK_MS = 7 * 86400000;

export function groupRoom<T extends Item>(grouping: RoomGrouping, items: T[], now: number): RoomGroup<T>[] {
  const buckets: RoomGroup<T>[] =
    grouping === "due"
      ? [
          { key: "soon", label: "Due soon", items: [] },
          // A dated thing that is not a deadline (a flight, a delivery, a dinner) is coming up, not due.
          { key: "upcoming", label: "Coming up", items: [] },
          { key: "later", label: "Later", items: [] },
          // A date that has passed (a receipt, a refund) is not "due": it goes under Earlier, newest first.
          { key: "past", label: "Earlier", items: [] },
          { key: "none", label: "No date", items: [] },
        ]
      : [
          { key: "week", label: "This week", items: [] },
          { key: "earlier", label: "Earlier", items: [] },
        ];
  const days = (i: T) => (i.date ? daysFromToday(i.date, new Date(now)) : null);
  for (const i of items) {
    if (grouping === "week") buckets[now - i.takenAt < WEEK_MS ? 0 : 1].items.push(i);
    else {
      const d = days(i);
      const at = d === null ? 4 : d < 0 || (d === 0 && isRecord(i)) ? 3 : !isDeadline(i.dateWhat) ? 1 : d <= SOON_DAYS ? 0 : 2;
      buckets[at].items.push(i);
    }
  }
  if (grouping === "due") {
    // Soonest first; past dates most recent first.
    for (const b of buckets.slice(0, 3)) b.items.sort((x, y) => (x.date ?? "").localeCompare(y.date ?? ""));
    buckets[3].items.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  }
  return buckets.filter((b) => b.items.length > 0);
}
