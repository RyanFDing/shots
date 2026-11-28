import { describe, expect, it } from "vitest";
import { todayBudget } from "./budget";

describe("Today shows at most three things", () => {
  it("the sample day: main card, two drafts, and the rest wait in the rooms", () => {
    expect(todayBudget({ hero: true, acts: 5, rows: 2 })).toEqual({ acts: 2, rows: 0, more: 5 });
  });
  it("drafts first, then rows, never more than three in total", () => {
    expect(todayBudget({ hero: true, acts: 1, rows: 4 })).toEqual({ acts: 1, rows: 1, more: 3 });
    expect(todayBudget({ hero: false, acts: 0, rows: 5 })).toEqual({ acts: 0, rows: 3, more: 2 });
  });
  it("shows everything when there is little", () => {
    expect(todayBudget({ hero: true, acts: 0, rows: 1 })).toEqual({ acts: 0, rows: 1, more: 0 });
  });
});
