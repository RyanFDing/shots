import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import { computeDueAt, localDay, parseWhen } from "../../../convex/lib/time";
import { psstLine } from "../../design/psst/lines";
import type { KeeperId } from "@/design/psst";
import { chooseFocus, skippedToday, type FocusMemory } from "./focus";
import { isBillWhat, isDeadline } from "../rooms/format";
import { SAMPLE_MODE } from "../../lib/sample-mode";

export type TodayData = FunctionReturnType<typeof api.today.get>;
type Card = TodayData["handful"][number];
export type Section = "missed" | "justIn" | "handful" | "thin";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ROOM_NAMES: Record<string, string> = { deadlines: "Deadlines", chats: "Chats", money: "Money", ideas: "Ideas", unsorted: "Unsorted" };
const KEEPER_NAME: Record<KeeperId, string> = { tock: "Tock", murmur: "Murmur", penny: "Penny", mote: "Mote" };
export const ROOM_KEEPER: Record<string, KeeperId> = { deadlines: "tock", chats: "murmur", money: "penny", ideas: "mote", unsorted: "mote" };
const NOUNS = ["sign-up", "booking", "appointment", "cleaning", "receipt", "ticket", "bill", "invoice", "flyer", "reservation", "schedule", "concert", "assignment"];

export type Item = {
  id: string;
  section: Section;
  keeper: KeeperId;
  roomName: string;
  title: string;
  imageUrl: string | null;
  date: Card["date"];
  line: string | null;
  takenAt: number;
  reminder: Card["reminder"];
  actions: Card["actions"];
  handled: boolean;
};

export const clockLabel = (ms: number, tz: number) => {
  const d = new Date(ms - tz * 60000);
  const h = d.getUTCHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export function dateLabel(when: string): string {
  const p = parseWhen(when, 0);
  if (!p) return when;
  const base = `${DAYS[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()]}, ${MONTHS[p.mo - 1]} ${p.d}`;
  if (!p.hasTime) return base;
  return `${base}, ${p.hh % 12 === 0 ? 12 : p.hh % 12}:${String(p.mm).padStart(2, "0")} ${p.hh < 12 ? "AM" : "PM"}`;
}

// "Mon 9:00 AM" inside the next week, "Nov 30, 9:00 AM" after that.
export function whenLabel(ms: number, now: number, tz: number): string {
  const d = new Date(ms - tz * 60000);
  const days = (Date.parse(localDay(ms, tz)) - Date.parse(localDay(now, tz))) / 86400000;
  const day = days < 7 ? DAYS[d.getUTCDay()] : `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()},`;
  return `${day} ${clockLabel(ms, tz)}`;
}

export const remindLabel = (item: Item, now: number, tz: number): string | null =>
  item.date ? whenLabel(computeDueAt(item.date.when, now, tz), now, tz) : null;

// The noun comes from the title's last word, else from the first date's own label ("Pottery class sign-up closes").
function noun(title: string, what?: string): string | null {
  const last = title.trim().split(/\s+/).pop()?.toLowerCase() ?? "";
  if (NOUNS.includes(last)) return last;
  return what?.toLowerCase().split(/\s+/).find((w) => NOUNS.includes(w)) ?? null;
}

// No break inside "sign-up" or between a month and its day.
const noBreak = (s: string) => s.replace(/-/g, "\u2060-\u2060").replace(/([A-Z][a-z]{2}) (\d)/g, "$1\u00a0$2");

// Fixed templates, never model-written. The noun comes from the title's last word.
export function headline(item: Item, now: number, tz: number): { name: string; rest: string } {
  const name = KEEPER_NAME[item.keeper];
  const n = noun(item.title, item.date?.what);
  const when = item.date ? parseWhen(item.date.when, tz) : null;
  const dow = when ? DAYS_LONG[new Date(Date.UTC(when.y, when.mo - 1, when.d)).getUTCDay()] : null;
  const days = when ? Math.round((Date.parse(when.day) - Date.parse(localDay(now, tz))) / 86400000) : null;
  const closes = days === null ? "" : days === 0 ? "today" : days === 1 ? "tomorrow" : days < 7 ? dow! : `${MONTHS[when!.mo - 1]} ${when!.d}`;
  if (item.section === "missed") return { name, rest: `reminded you about ${n ? `the ${n}` : "this one"}.` };
  // What the date is: a sign-up closes, a bill is due, an appointment or a concert is just on a day.
  const what = item.date?.what ?? "";
  const kind = /\bclos(e|es|ing)\b/i.test(what) ? "closes" : isDeadline(what) ? "due" : "on";
  if (item.section === "justIn") {
    if (n && closes) return { name, rest: noBreak(kind === "closes" ? `filed a ${n} that closes ${closes}.` : kind === "due" ? `filed a ${n} that's due ${closes}.` : `filed a ${n} for ${closes}.`) };
    return { name, rest: closes ? `filed one that's due ${closes}.` : `filed a new one in ${item.roomName}.` };
  }
  if (item.section === "thin") return { name, rest: "kept one worth another look." };
  if (item.keeper === "penny" && n && closes) return { name, rest: `says your ${n} is due ${closes}.` };
  if (n && dow && days !== null && days > 1 && days < 7) return { name, rest: noBreak(`found your ${dow} ${n}.`) };
  if (n && closes) return { name, rest: noBreak(kind === "on" ? `found your ${n} for ${closes}.` : `found your ${n}, due ${closes}.`) };
  if (closes) return { name, rest: noBreak(`has one for ${closes}.`) };
  return { name, rest: "has one for you." };
}

const weekdayOf = (when: string) => {
  const p = parseWhen(when, 0);
  return p ? DAYS_LONG[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()] : "soon";
};

// The keeper's line, from the kit's line bank and the card's own title and date. Null when the bank has nothing true to say.
function lineOf(c: Card, section: Section, keeper: KeeperId): string | null {
  const weekday = c.date ? weekdayOf(c.date.when) : null;
  if (section === "missed") return psstLine("system.reminder.fired");
  if (keeper === "tock" && weekday) return c.reminder?.state === "scheduled" ? psstLine("tock.handful.set", { weekday }) : psstLine("tock.handful.dated", { title: c.title, weekday });
  if (keeper === "murmur") return psstLine("murmur.handful", { title: c.title });
  if (section === "thin" && keeper === "mote") return psstLine("mote.thinday", { title: c.title, date: `${MONTHS[new Date(c.takenAt).getMonth()]} ${new Date(c.takenAt).getDate()}` });
  return null;
}

export type LineFallback = (title: string) => string | null;

export function toItem(c: Card, section: Section, fallback?: LineFallback): Item {
  const keeper = ROOM_KEEPER[c.category] ?? "mote";
  return {
    id: c._id,
    section,
    keeper,
    roomName: ROOM_NAMES[c.category] ?? "Unsorted",
    title: c.title,
    imageUrl: c.imageUrl,
    date: c.date,
    line: lineOf(c, section, keeper) ?? fallback?.(c.title) ?? null,
    takenAt: c.takenAt,
    reminder: c.reminder,
    actions: c.actions,
    handled: c.reminder?.state === "scheduled",
  };
}

export function buildItems(today: TodayData, fallback?: LineFallback): Item[] {
  const seen = new Set<string>();
  const out: Item[] = [];
  const add = (cards: Card[], section: Section) => {
    for (const c of cards) {
      if (seen.has(c._id)) continue;
      seen.add(c._id);
      out.push(toItem(c, section, fallback));
    }
  };
  add(today.justIn, "justIn");
  add(today.missed, "missed");
  add(today.handful, "handful");
  if (today.thin) add([today.thin], "thin");
  return out;
}

export type Screen =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "reading"; pending: number; rows: Item[] }
  | { kind: "focus"; focus: Item; position: number; total: number; rows: Item[] }
  | { kind: "done"; rows: Item[] };

export function buildScreen(
  today: TodayData | undefined,
  skipped: ReadonlySet<string>,
  fallback?: LineFallback,
  memory: FocusMemory | null = null,
): { screen: Screen; items: Item[]; memory: FocusMemory | null } {
  if (!today) return { screen: { kind: "loading" }, items: [], memory };
  const gone = skippedToday(memory, today.day);
  const items = buildItems(today, fallback).filter((i) => !skipped.has(i.id) && !gone.includes(i.id));
  const { focus, next } = chooseFocus(items, memory, today.day);
  const waitingJustIn = !items.some((i) => i.section === "justIn" && !i.handled);
  if (today.reading.pending > 0 && waitingJustIn) return { screen: { kind: "reading", pending: today.reading.pending, rows: items.slice(0, 3) }, items, memory };
  if (focus) {
    const rows = items.filter((i) => i !== focus).slice(0, 2);
    return { screen: { kind: "focus", focus, position: items.indexOf(focus) + 1, total: items.length, rows }, items, memory: next };
  }
  if (items.length === 0 && today.reading.total === 0) return { screen: { kind: "empty" }, items, memory };
  return { screen: { kind: "done", rows: items.slice(0, 3) }, items, memory };
}

// shown: how many things Today shows in all (the main card, drafts and rows; budget.ts), when known.
export function captionFor(screen: Extract<Screen, { kind: "focus" }>, shown?: number): string {
  const { position } = screen;
  const total = shown ?? screen.total;
  // "1 of 3" read as "item 1 of 3" (docs/PRO-BAR.md): say how many are for today, then how many are left.
  const count = position <= 1 ? `${total} for today` : `${position - 1} done · ${total - position + 1} left`;
  // The hero card's pill already says "Just in", so the caption does not repeat it.
  return count;
}

// One calendar action everywhere (docs/CRITIC.md fix 4): the same button labels and the same caption under it.
export const calendarLabel = (money: boolean) => (money ? "Add due date to Calendar" : "Add to Calendar");
export const calendarCaption = (o: { time: string; sameDay: boolean; closes: boolean; money: boolean }) =>
  // The event sits on the real date; only the calendar file carries the alert (a Google link can't set one).
  `The event goes on the real date. Calendar app alerts you ${o.time}, ${o.sameDay ? "an hour before" : "the day before"}${o.closes ? " it closes" : o.money ? " it's due" : ""}.${o.money ? " Shots never pays or moves money." : ""}`;

// The hero already shows the title and date, so a keeper line that starts by restating them loses that first sentence.
export const heroLine = (item: Item): string | null => {
  const line = item.line?.trim();
  if (!line) return null;
  const parts = line.split(/(?<=[.!?])\s+/);
  return parts.length > 1 && parts[0]!.toLowerCase().includes(item.title.trim().toLowerCase()) ? parts.slice(1).join(" ") : line;
};

// A bill has a date it is due by. A boarding pass, receipt or refund in Money has a date too, but nothing is due,
// so it gets plain calendar copy, as on the screenshot page (\`isBill\` in src/app/shot/[id].tsx).
export const isBillItem = (item: Pick<Item, "keeper" | "date">) => item.keeper === "penny" && isBillWhat(item.date?.what);

export function actionsFor(item: Item, now: number, tz: number) {
  const bill = isBillItem(item);
  const label = remindLabel(item, now, tz);
  const doneLabel = bill ? "I already paid" : noun(item.title, item.date?.what) === "sign-up" ? "I already signed up" : "Already done";
  const sameDay = item.date ? localDay(computeDueAt(item.date.when, now, tz), tz) === item.date.when.slice(0, 10) : false;
  const when = sameDay ? "an hour before" : "the day before";
  const closes = item.section === "justIn" && noun(item.title, item.date?.what) === "sign-up" ? " it closes" : "";
  const web = process.env.EXPO_OS === "web";
  const tail = bill ? "Shots never pays or moves money." : "You can turn the reminder off anytime.";
  if (item.actions.primary === "remind" && label)
    // On the web, one verb per kind of item on every screen (docs/PRO-BAR.md fix B1): the button says what Shots
    // does (puts it in your calendar), the line under it says when. A bill is never "Pay".
    return web
      ? {
          primary: calendarLabel(bill),
          primaryKind: "remind" as const,
          secondary: bill ? "Open the bill" : doneLabel,
          secondaryKind: bill ? ("see" as const) : ("done" as const),
          note: calendarCaption({ time: label, sameDay, closes: closes !== "", money: bill }),
        }
      : {
          primary: `Remind me ${label}`,
          primaryKind: "remind" as const,
          secondary: doneLabel,
          secondaryKind: "done" as const,
          note: `We'll remind you once, ${when}${closes}. ${tail}`,
        };
  if (item.actions.primary === "see")
    return { primary: "See it", primaryKind: "see" as const, secondary: doneLabel, secondaryKind: "done" as const, note: "Opens the screenshot. Nothing changes until you decide." };
  if (item.actions.primary === "done")
    return {
      primary: "Done",
      primaryKind: "done" as const,
      secondary: "Change reminder",
      secondaryKind: "remind" as const,
      note: item.reminder ? `Reminder set · ${whenLabel(item.reminder.dueAt, now, tz)}. Done takes it off today.` : "Done takes it off today.",
    };
  return {
    primary: `Keep in ${item.roomName}`,
    primaryKind: "keep" as const,
    secondary: "Not now",
    secondaryKind: "skip" as const,
    note: "No reminder, no second ping. It stays in its room.",
  };
}

export type ReminderRow = TodayData["reminders"][number];

// A reminder is listed unless its card is already on screen (the focus or a handful row).
export const extraReminders = (today: TodayData, rendered: Item[]): ReminderRow[] => today.reminders.filter((r) => !rendered.some((i) => i.id === r.screenshotId));

export const sourceLine = (item: Item): string => {
  // The sample was read ahead of time, not when this page opened (PSYCH-AUDIT-FINAL m8).
  if (item.section === "justIn") return SAMPLE_MODE ? "A sample, read ahead of time." : "Read when you opened Shots.";
  const d = new Date(item.takenAt);
  return `Saved ${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

export const rowSubtitle = (item: Item, now: number, tz: number): string => {
  if (item.handled && item.reminder) return `Reminder set · ${whenLabel(item.reminder.dueAt, now, tz)}`;
  const d = new Date(item.takenAt);
  const saved = `Saved ${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return item.date ? `${saved} · due ${dateLabel(item.date.when).replace(/, \d+:\d+ [AP]M$/, "")}` : saved;
};
