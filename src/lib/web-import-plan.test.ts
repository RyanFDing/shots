import { describe, expect, it } from "vitest";
import { assetIdFor, fitWithin, hex, pickedDate, planPicked, whenLabel } from "./web-import-plan";

describe("fitWithin", () => {
  it("keeps small images as they are", () => expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 }));
  it("scales a tall phone screenshot so the long side is 1280", () => expect(fitWithin(1179, 2556)).toEqual({ width: 590, height: 1280 }));
  it("scales a wide one by its width", () => expect(fitWithin(2560, 1600)).toEqual({ width: 1280, height: 800 }));
  it("never returns a zero side", () => expect(fitWithin(1, 100000).width).toBe(1));
});

describe("planPicked", () => {
  const p = (key: string, modified: number) => ({ key, modified });
  it("drops duplicates within one pick", () => {
    expect(planPicked([p("a", 1), p("a", 1), p("b", 2)], null).keep.map((x) => x.key)).toEqual(["b", "a"]);
  });
  it("keeps the newest that fit the allowance and counts the rest", () => {
    const plan = planPicked([p("old", 1), p("new", 3), p("mid", 2)], 2);
    expect(plan.keep.map((x) => x.key)).toEqual(["new", "mid"]);
    expect(plan.leftOut).toBe(1);
  });
  it("keeps nothing when the allowance is used up", () => {
    expect(planPicked([p("a", 1)], 0)).toEqual({ keep: [], leftOut: 1 });
  });
});

describe("ids and labels", () => {
  it("hex-encodes a digest and prefixes web ids", () => {
    expect(hex(new Uint8Array([0, 15, 255]).buffer)).toBe("000fff");
    expect(assetIdFor("abc")).toBe("web:abc");
  });
  it("says today or tomorrow", () => {
    const now = new Date(2026, 10, 28, 10, 0).getTime();
    expect(whenLabel(new Date(2026, 10, 28, 15, 30).getTime(), now, "en-US")).toBe("3:30 PM today");
    expect(whenLabel(new Date(2026, 10, 29, 9, 14).getTime(), now, "en-US")).toBe("9:14 AM tomorrow");
  });
});

describe("pickedDate", () => {
  const now = 1_700_000_000_000;
  it("keeps a real old date", () => expect(pickedDate(now - 3 * 86_400_000, now)).toEqual({ modified: now - 3 * 86_400_000, dateUnknown: false }));
  it("treats a date within 2 minutes of the pick as unknown", () => expect(pickedDate(now - 60_000, now)).toEqual({ modified: now, dateUnknown: true }));
  it("treats a missing date as unknown", () => expect(pickedDate(0, now)).toEqual({ modified: now, dateUnknown: true }));
  it("keeps one just over 2 minutes old", () => expect(pickedDate(now - 121_000, now).dateUnknown).toBe(false));
});
