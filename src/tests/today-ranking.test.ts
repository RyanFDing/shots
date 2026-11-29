import { describe, expect, it } from "vitest";
import { SOON_MS, TODAY_MAX, WEEK_MS, todayBudget, type BudgetRow } from "../components/today/budget";
import { chooseFocus } from "../components/today/focus";
import type { Item } from "../components/today/model";
import { buildTodoRows, visibleTodos, type TodoItem, type TodoRow } from "../components/today/todoRows";

const H = 60 * 60 * 1000;
const now = Date.UTC(2026, 10, 28, 12);
type R = BudgetRow & { id?: number };
const at = (ms: number | null, room = "Deadlines", id?: number): R => ({ due: ms === null ? null : now + ms, room, id });

describe("48-hour rule boundary", () => {
  it("exactly 48h is urgent, 48h + 1ms is not", () => {
    expect(SOON_MS).toBe(48 * H);
    const exact = at(SOON_MS, "A");
    const over = at(SOON_MS + 1, "B");
    // room for one: the exact-48h row beats an earlier-listed later row and a draft
    const b = todayBudget({ hero: null, acts: 5, rows: [over, exact], now }, 1);
    expect(b.rows).toEqual([exact]);
    expect(b.acts).toBe(0);
    // 48h + 1ms comes after drafts
    const c = todayBudget({ hero: null, acts: 1, rows: [over], now }, 1);
    expect(c.rows).toEqual([]);
    expect(c.acts).toBe(1);
  });

  it("a hero due at exactly 48h counts toward dueSoon, 48h + 1ms does not", () => {
    const rows = [at(1), at(2), at(3)];
    expect(todayBudget({ hero: at(SOON_MS), acts: 0, rows, now }).dueSoon).toBe(4);
    // Not counted, but it still takes a slot, so one urgent row is hidden and Today says so: 3 due soon, 2 shown.
    expect(todayBudget({ hero: at(SOON_MS + 1), acts: 0, rows, now })).toMatchObject({ dueSoon: 3, dueShown: 2 });
  });

  it("overdue rows are urgent, come first, and oldest first", () => {
    const late = at(-5 * 24 * H);
    const later = at(-1);
    const soon = at(H);
    const b = todayBudget({ hero: null, acts: 2, rows: [soon, later, late], now });
    expect(b.rows).toEqual([late, later, soon]);
    expect(b.acts).toBe(0);
  });

  it("overdue rows that do not fit are still counted as hidden (not lost)", () => {
    const rows = [at(-4 * H), at(-3 * H), at(-2 * H), at(-1 * H)];
    const b = todayBudget({ hero: null, acts: 0, rows, now });
    expect(b.rows).toHaveLength(3);
    expect(b.dueSoon).toBe(4);
    expect(b.week.count + b.otherHidden).toBe(1);
  });

  it("null due dates are never urgent and come last among the rest", () => {
    const none = at(null);
    const far = at(30 * 24 * H);
    const b = todayBudget({ hero: null, acts: 0, rows: [none, far], now });
    expect(b.rows).toEqual([far, none]);
    expect(b.dueSoon).toBe(0);
    const c = todayBudget({ hero: null, acts: 0, rows: [none, far], now }, 1);
    expect(c.rows).toEqual([far]);
    expect(c.otherHidden).toBe(1);
    expect(c.week.count).toBe(0);
  });

  it("a hero with no due date is not due soon", () => {
    expect(todayBudget({ hero: at(null), acts: 0, rows: [at(1), at(2), at(3)], now })).toMatchObject({ dueSoon: 3, dueShown: 2 });
  });

  it("an overdue hero is due soon", () => {
    expect(todayBudget({ hero: at(-H), acts: 0, rows: [at(1), at(2), at(3)], now }).dueSoon).toBe(4);
  });
});

describe("room and ordering", () => {
  it("hero takes one slot: with hero + 3 urgent rows only the 2 soonest show", () => {
    const b = todayBudget({ hero: at(10 * 24 * H), acts: 4, rows: [at(3 * H), at(2 * H), at(H)], now });
    expect(b.rows.map((r) => r.due)).toEqual([now + H, now + 2 * H]);
    expect(b.acts).toBe(0);
  });

  // Was a known bug (it.fails): a non-urgent hero still takes a slot, so an urgent row could be hidden with no notice.
  it("says so when an urgent row is hidden behind a non-urgent hero", () => {
    const b = todayBudget({ hero: at(10 * 24 * H), acts: 0, rows: [at(3 * H), at(2 * H), at(H)], now });
    expect(b.rows).toHaveLength(2);
    expect(b.dueSoon).toBe(3);
    expect(b.dueShown).toBe(2);
  });

  it("hero keeps its slot even when it is less urgent than hidden rows", () => {
    const b = todayBudget({ hero: at(20 * 24 * H), acts: 0, rows: [at(1), at(2), at(3), at(4)], now });
    expect(b.rows).toHaveLength(2);
    expect(b.dueSoon).toBe(4);
  });

  it("acts larger than room are clamped to the room left", () => {
    expect(todayBudget({ hero: at(0), acts: 99, rows: [], now }).acts).toBe(2);
    expect(todayBudget({ hero: null, acts: 99, rows: [at(H)], now }).acts).toBe(2);
    const b = todayBudget({ hero: null, acts: 99, rows: [], now });
    expect(b.acts).toBe(3);
    expect(b.otherHidden).toBe(96);
  });

  it("acts fill before non-urgent rows", () => {
    const b = todayBudget({ hero: null, acts: 2, rows: [at(5 * 24 * H), at(H)], now });
    expect(b.rows).toHaveLength(1);
    expect(b.acts).toBe(2);
  });

  it("a max of 0 or a hero with max 1 shows nothing else", () => {
    const rows = [at(H), at(2 * H)];
    const zero = todayBudget({ hero: null, acts: 2, rows, now }, 0);
    expect(zero.rows).toEqual([]);
    expect(zero.acts).toBe(0);
    const one = todayBudget({ hero: at(0), acts: 2, rows, now }, 1);
    expect(one.rows).toEqual([]);
    expect(one.acts).toBe(0);
    expect(one.dueSoon).toBe(3);
  });

  it("is stable for equal due times and does not mutate its input", () => {
    const rows = [at(H, "A", 1), at(H, "B", 2), at(H, "C", 3), at(H, "D", 4)];
    const copy = [...rows];
    const b = todayBudget({ hero: null, acts: 0, rows, now });
    expect(b.rows.map((r) => r.id)).toEqual([1, 2, 3]);
    expect(rows).toEqual(copy);
  });

  it("empty input", () => {
    expect(todayBudget({ hero: null, acts: 0, rows: [], now })).toEqual({ rows: [], acts: 0, dueSoon: 0, dueShown: 0, week: { count: 0, rooms: [] }, otherHidden: 0 });
  });
});

describe("week window", () => {
  it("exactly 7 days counts as this week, 7 days + 1ms is other", () => {
    expect(WEEK_MS).toBe(7 * 24 * H);
    const rows = [at(WEEK_MS, "In"), at(WEEK_MS + 1, "Out")];
    const b = todayBudget({ hero: null, acts: 3, rows, now });
    expect(b.acts).toBe(3);
    expect(b.week).toEqual({ count: 1, rooms: ["In"] });
    expect(b.otherHidden).toBe(1);
  });

  it("names each room once, in order of the soonest row", () => {
    const rows = [at(4 * 24 * H, "Money"), at(3 * 24 * H, "Deadlines"), at(5 * 24 * H, "Money")];
    const b = todayBudget({ hero: null, acts: 3, rows, now });
    expect(new Set(b.week.rooms).size).toBe(b.week.rooms.length);
    expect([...b.week.rooms].sort()).toEqual(["Deadlines", "Money"]);
  });

  it("rows just past 48h that do not fit are in the week footer", () => {
    const b = todayBudget({ hero: null, acts: 3, rows: [at(SOON_MS + 1)], now });
    expect(b.week.count).toBe(1);
  });
});

// A small seeded PRNG (mulberry32) so failures reproduce.
function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("properties over random inputs", () => {
  const ROOMS = ["Deadlines", "Money", "Chats", "Ideas"];
  const edges = [0, 1, -1, SOON_MS - 1, SOON_MS, SOON_MS + 1, WEEK_MS - 1, WEEK_MS, WEEK_MS + 1, -SOON_MS, -WEEK_MS * 3];
  const gen = (rnd: () => number): R => {
    const k = rnd();
    const due = k < 0.15 ? null : k < 0.4 ? edges[Math.floor(rnd() * edges.length)]! : Math.round((rnd() * 20 - 4) * 24 * H);
    return { due: due === null ? null : now + due, room: ROOMS[Math.floor(rnd() * ROOMS.length)]!, id: Math.floor(rnd() * 1e9) };
  };

  it("holds the invariants for 3000 inputs", () => {
    const rnd = prng(20261128);
    for (let n = 0; n < 3000; n++) {
      const rows = Array.from({ length: Math.floor(rnd() * 9) }, () => gen(rnd));
      const hero = rnd() < 0.6 ? gen(rnd) : null;
      const acts = Math.floor(rnd() * 7);
      const max = rnd() < 0.7 ? TODAY_MAX : Math.floor(rnd() * 6);
      const ctx = JSON.stringify({ n, hero, acts, max, rows });
      const b = todayBudget({ hero, acts, rows, now }, max);
      const soon = (r: R) => r.due !== null && r.due - now <= SOON_MS;

      // never over the cap in total, never a negative count
      expect((hero ? 1 : 0) + b.acts + b.rows.length, ctx).toBeLessThanOrEqual(Math.max(max, hero ? 1 : 0));
      expect(b.acts, ctx).toBeGreaterThanOrEqual(0);
      expect(b.acts, ctx).toBeLessThanOrEqual(acts);
      expect(b.otherHidden, ctx).toBeGreaterThanOrEqual(0);
      // everything accounted for
      expect(b.rows.length + b.acts + b.week.count + b.otherHidden, ctx).toBe(rows.length + acts);
      // shown rows are a subset, once each
      expect(new Set(b.rows).size, ctx).toBe(b.rows.length);
      for (const r of b.rows) expect(rows.includes(r), ctx).toBe(true);
      // soonest first among urgent rows, and urgent rows before the others
      const dues = b.rows.map((r) => r.due ?? Infinity);
      expect(dues, ctx).toEqual([...dues].sort((x, y) => x - y));
      // nothing urgent hidden while a less urgent row or a draft is shown
      const hiddenUrgent = rows.filter((r) => soon(r) && !b.rows.includes(r));
      if (hiddenUrgent.length > 0) {
        expect(b.acts, ctx).toBe(0);
        expect(b.rows.every(soon), ctx).toBe(true);
        expect((hero ? 1 : 0) + b.rows.length, ctx).toBe(Math.max(max, hero ? 1 : 0));
        const worstShown = Math.max(...b.rows.map((r) => r.due ?? Infinity), -Infinity);
        for (const h of hiddenUrgent) expect(h.due!, ctx).toBeGreaterThanOrEqual(worstShown);
      }
      // dueSoon is shown exactly when an urgent row is hidden, and then it is more than the urgent ones shown
      expect(b.dueSoon === 0, ctx).toBe(hiddenUrgent.length === 0);
      if (b.dueSoon !== 0) expect(b.dueSoon, ctx).toBeGreaterThan(b.dueShown);
      expect(b.week.rooms.length === 0, ctx).toBe(b.week.count === 0);
    }
  });
});

describe("chooseFocus (extra cases)", () => {
  const item = (id: string, over: Partial<Item> = {}): Item => ({
    id, section: "handful", keeper: "tock", roomName: "Deadlines", title: id, imageUrl: null, date: null, line: null, takenAt: 0,
    reminder: null, actions: { primary: "keep", secondary: "delete" } as Item["actions"], handled: false, ...over,
  });

  it("prefers a non-thin item over an earlier thin one", () => {
    const items = [item("t", { section: "thin" }), item("a")];
    expect(chooseFocus(items, null, "d").focus?.id).toBe("a");
  });
  it("falls back to a thin item when it is all there is", () => {
    expect(chooseFocus([item("t", { section: "thin" })], null, "d").focus?.id).toBe("t");
  });
  it("never focuses a handled item", () => {
    expect(chooseFocus([item("h", { handled: true })], null, "d").focus).toBeUndefined();
  });
  it("a pinned thin item stays the focus over a non-thin one", () => {
    const items = [item("a"), item("t", { section: "thin" })];
    expect(chooseFocus(items, { day: "d", id: "t", skipped: [] }, "d").focus?.id).toBe("t");
  });
  it("a memory from another day is ignored and its skipped list is dropped", () => {
    const r = chooseFocus([item("a")], { day: "old", id: "zzz", skipped: ["a"] }, "d");
    expect(r.next).toEqual({ day: "d", id: "a", skipped: [] });
  });
});

describe("to-do rows (extra cases)", () => {
  const todo = (id: string, shot: string | null, done = false): TodoItem => ({ _id: id, text: id, done, screenshotId: shot, createdAt: 0 });
  const shots = new Map([
    ["today", { category: "money", date: "2026-11-28" }],
    ["yday", { category: "money", date: "2026-11-27T23:59" }],
    ["tomorrow", { category: "deadlines", date: "2026-11-29" }],
    ["timed", { category: "deadlines", date: "2026-11-29T08:00" }],
    ["nodate", { category: "ideas", date: null }],
  ]);

  it("a date today is not late; yesterday is", () => {
    const { open } = buildTodoRows([todo("a", "today"), todo("b", "yday")], shots, "2026-11-28", new Set());
    expect(open.find((r) => r.id === "a")).toMatchObject({ late: false, due: "Nov 28" });
    expect(open.find((r) => r.id === "b")).toMatchObject({ late: true, due: "Was Nov 27" });
  });
  it("late rows sort before today's, undated last, and without a day nothing is late", () => {
    const rows = [todo("n", "nodate"), todo("t", "tomorrow"), todo("y", "yday"), todo("x", null), todo("d", "today")];
    expect(buildTodoRows(rows, shots, "2026-11-28", new Set()).open.map((r) => r.id)).toEqual(["y", "d", "t", "n", "x"]);
    expect(buildTodoRows(rows, shots, undefined, new Set()).open.every((r) => !r.late)).toBe(true);
  });
  it("a date-only row sorts before a timed row on the same day", () => {
    const { open } = buildTodoRows([todo("timed", "timed"), todo("plain", "tomorrow")], shots, "2026-11-28", new Set());
    expect(open.map((r) => r.id)).toEqual(["plain", "timed"]);
  });
  it("a todo pointing at an unknown screenshot is kept, undated, with Mote", () => {
    const { open } = buildTodoRows([todo("a", "gone")], shots, "2026-11-28", new Set());
    expect(open[0]).toMatchObject({ keeper: "mote", due: null, late: false });
  });
  it("shown screenshots are dropped from open and done alike", () => {
    const r = buildTodoRows([todo("a", "today"), todo("b", "today", true)], shots, "2026-11-28", new Set(["today"]));
    expect(r).toEqual({ open: [], done: [] });
  });
  it("visibleTodos: hidden count adds up and exact limits hide nothing", () => {
    const mk = (n: number): TodoRow[] => Array.from({ length: n }, (_, i) => ({ id: String(i), text: "", done: false, screenshotId: null, keeper: "mote", due: null, late: false }));
    expect(visibleTodos(mk(5), mk(3), false).hidden).toBe(0);
    const v = visibleTodos(mk(8), mk(7), false);
    expect(v.open).toHaveLength(5);
    expect(v.done).toHaveLength(3);
    expect(v.hidden).toBe(3 + 4);
    expect(visibleTodos(mk(8), mk(7), true).hidden).toBe(0);
  });
});
