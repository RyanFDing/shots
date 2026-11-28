import { describe, expect, it } from "vitest";
import manifest from "../../demo-screenshots/manifest.json";
import { countRooms, progressOf } from "./library-counts";

describe("sample library counts", () => {
  const counts = countRooms(manifest.map((m) => m.room));
  it("rooms add up to the total that Ask and the reveal show", () => {
    expect(counts.tock + counts.murmur + counts.penny + counts.mote + counts.unsorted).toBe(counts.total);
    expect(progressOf(counts).read).toBe(counts.total);
    expect(counts.total).toBe(manifest.length);
  });
});
