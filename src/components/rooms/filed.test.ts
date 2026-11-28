import { describe, expect, it } from "vitest";
import { chipLabel, dueSoon, filedWhen, recentlyFiled, roomChips, type FiledItem } from "./filed";

const tz = 480;
const now = Date.parse("2026-11-15T17:40:00-08:00");
const at = (s: string) => Date.parse(s);
const items: FiledItem[] = [
  { id: "a", title: "Pottery night", category: "deadlines", takenAt: at("2026-11-15T09:12:00-08:00"), imageUrl: null },
  { id: "b", title: "Rent", category: "chats", takenAt: at("2026-11-14T15:12:00-08:00"), imageUrl: null },
  { id: "c", title: "Blurry", category: "unsorted", takenAt: at("2026-11-15T10:00:00-08:00"), imageUrl: null },
  { id: "d", title: "Bill", category: "money", takenAt: at("2026-11-12T08:00:00-08:00"), imageUrl: null },
];

describe("rooms filed", () => {
  it("prefers the handful count over New today", () => {
    const chips = roomChips(items, ["chats", "money", "money"], now, tz);
    expect(chipLabel(chips.money!)).toBe("2 in today's handful");
    expect(chipLabel(chips.chats!)).toBe("1 in today's handful");
    expect(chipLabel(chips.deadlines!)).toBe("New today");
    expect(chips.ideas).toBeUndefined();
  });
  it("lists the newest filed items, skipping unsorted", () => {
    expect(recentlyFiled(items).map((i) => i.id)).toEqual(["a", "b", "d"]);
  });
  it("labels the filed time", () => {
    expect(filedWhen(items[0].takenAt, now, tz)).toBe("today, 9:12 AM");
    expect(filedWhen(items[1].takenAt, now, tz)).toBe("yesterday, 3:12 PM");
    expect(filedWhen(items[3].takenAt, now, tz)).toBe("Nov 12");
  });
  it("counts only items due within 3 days", () => {
    const day = (n: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const cards = [
      { category: "deadlines", date: { when: `${day(0)}T10:00` } },
      { category: "deadlines", date: { when: day(3) } },
      { category: "deadlines", date: { when: day(4) } },
      { category: "money", date: { when: day(-1) } },
      { category: "chats", date: null },
    ];
    expect(dueSoon(cards, now)).toEqual({ deadlines: 2 });
  });
  it("a flight or a delivery tomorrow is coming up, not due soon, matching the room's own groups", () => {
    const day = (n: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const cards = [
      { category: "deadlines", date: { when: day(1), what: "Skyloom flight SL 208 boarding" } },
      { category: "money", date: { when: day(1), what: "Cloudstep lamp estimated delivery" } },
      { category: "money", date: { when: day(2), what: "Willow Grid Energy bill due" } },
    ];
    expect(dueSoon(cards, now)).toEqual({ money: 1 });
  });
});
