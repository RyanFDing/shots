import { describe, expect, it } from "vitest";
import { todayBudget } from "./budget";

const H = 60 * 60 * 1000;
const now = Date.UTC(2026, 10, 15, 17);
const row = (hours: number | null, room = "Deadlines") => ({ due: hours === null ? null : now + hours * H, room });

describe("Today shows at most three things, and never hides something urgent", () => {
  it("five due tomorrow: the three soonest show, and it says how many are due soon", () => {
    const rows = [row(30), row(20), row(26), row(22), row(28)];
    const b = todayBudget({ hero: null, acts: 2, rows, now });
    expect(b.rows.map((r) => r.due)).toEqual([row(20).due, row(22).due, row(26).due]);
    expect(b.acts).toBe(0);
    expect(b.dueSoon).toBe(5);
  });
  it("anything due within 48 hours takes a slot before drafts", () => {
    const b = todayBudget({ hero: row(100), acts: 3, rows: [row(200), row(40)], now });
    expect(b.rows.map((r) => r.due)).toEqual([row(40).due]);
    expect(b.acts).toBe(1);
  });
  it("the sample day: main card and two drafts; the rows due this week are named in the footer", () => {
    const b = todayBudget({ hero: row(120), acts: 5, rows: [row(9 * 24, "Deadlines"), row(6 * 24, "Money")], now });
    expect(b.acts).toBe(2);
    expect(b.rows).toEqual([]);
    expect(b.week).toEqual({ count: 1, rooms: ["Money"] });
    expect(b.otherHidden).toBe(3 + 1);
    expect(b.dueSoon).toBe(0);
  });
  it("shows everything when there is little", () => {
    const b = todayBudget({ hero: row(10), acts: 0, rows: [row(null)], now });
    expect(b.rows).toHaveLength(1);
    expect(b.week.count).toBe(0);
    expect(b.otherHidden).toBe(0);
  });
});
