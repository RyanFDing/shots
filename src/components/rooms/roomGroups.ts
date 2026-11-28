import { daysFromToday, type Category } from "./format";

export type RoomGrouping = "due" | "week";
type Item = { takenAt: number; date?: string | null };
export type RoomGroup<T> = { key: string; label: string; items: T[] };

// Deadlines and Money group by when they are due; Chats and Ideas by when they were taken. Unsorted and All keep the date lines.
export const groupingFor = (category: Category): RoomGrouping | undefined =>
  category === "deadlines" || category === "money" ? "due" : category === "chats" || category === "ideas" ? "week" : undefined;

const SOON_DAYS = 14; // shortcut: "Due soon" is a fixed two-week window (past dates included, they still need a look), tune when real use shows a better cut
const WEEK_MS = 7 * 86400000;

export function groupRoom<T extends Item>(grouping: RoomGrouping, items: T[], now: number): RoomGroup<T>[] {
  const buckets: RoomGroup<T>[] =
    grouping === "due"
      ? [
          { key: "soon", label: "Due soon", items: [] },
          { key: "later", label: "Later", items: [] },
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
      buckets[d === null ? 2 : d <= SOON_DAYS ? 0 : 1].items.push(i);
    }
  }
  if (grouping === "due") {
    // Upcoming first, soonest on top; past dates after them, most recent first.
    const dkey = (i: T) => (i.date ?? "").slice(0, 10);
    buckets[0].items.sort((a, b) => {
      const da = days(a) ?? 0;
      const db = days(b) ?? 0;
      if (da >= 0 !== db >= 0) return da >= 0 ? -1 : 1;
      return da >= 0 ? dkey(a).localeCompare(dkey(b)) : dkey(b).localeCompare(dkey(a));
    });
    buckets[1].items.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  }
  return buckets.filter((b) => b.items.length > 0);
}
