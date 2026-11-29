import { describe, expect, it } from "vitest";
import { webTextScale } from "./textScale";

describe("webTextScale (the browser's text-size setting, docs/A11Y-2.md m5)", () => {
  it("leaves the default and smaller settings alone, scales larger ones up to 2x", () => {
    expect(webTextScale(16)).toBe(1);
    expect(webTextScale(12)).toBe(1);
    expect(webTextScale(NaN)).toBe(1);
    expect(webTextScale(null)).toBe(1);
    expect(webTextScale(20)).toBe(1.25);
    expect(webTextScale(48)).toBe(2);
  });
});
