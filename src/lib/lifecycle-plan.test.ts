import { describe, expect, it } from "vitest";
import { AWAY_MS, shouldCallAppOpened, STALE_MS } from "./lifecycle-plan";

describe("shouldCallAppOpened", () => {
  it("runs once on page load", () => expect(shouldCallAppOpened(1000, null, null)).toBe(true));
  it("does not run on a short return to the tab", () => expect(shouldCallAppOpened(AWAY_MS, 0, 1)).toBe(false));
  it("runs after the tab was hidden for 30 minutes", () => expect(shouldCallAppOpened(AWAY_MS + 5, 5, 5)).toBe(true));
  it("runs on return after half a day even if hidden briefly", () => expect(shouldCallAppOpened(STALE_MS, 0, STALE_MS - 1000)).toBe(true));
  it("does not run while the tab stays visible for a short time", () => expect(shouldCallAppOpened(60_000, 0, null)).toBe(false));
});
