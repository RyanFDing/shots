import { describe, expect, test } from "vitest";
import { roomDate } from "./rooms";

const NOW = Date.UTC(2026, 10, 28, 12);
const d = (when: string, what: string, confident = true) => ({ when, what, confident });

describe("roomDate: the date a room files a screenshot by", () => {
  test("the soonest date from today on, whatever order the reading listed them in", () => {
    expect(roomDate([d("2026-12-12", "event starts"), d("2026-12-01", "RSVP deadline")], NOW)?.what).toBe("RSVP deadline");
  });
  test("a bill's due date, not its earlier statement date", () => {
    expect(roomDate([d("2026-11-01", "statement"), d("2026-12-05", "payment due")], NOW)?.what).toBe("payment due");
  });
  test("all past: the latest one; unsure dates don't count", () => {
    expect(roomDate([d("2026-10-01", "a"), d("2026-11-20", "b"), d("2026-12-20", "c", false)], NOW)?.what).toBe("b");
    expect(roomDate([d("2026-12-20", "c", false)], NOW)).toBeNull();
    expect(roomDate(undefined, NOW)).toBeNull();
  });
});
