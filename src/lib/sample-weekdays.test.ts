import { describe, expect, it } from "vitest";
import acts from "../../demo-screenshots/act-manifest.json";
import manifest from "../../demo-screenshots/manifest.json";

// The sample world is November 2026 (Sun, Nov 15 is "today"). Every "Saturday, Nov 21" in the readings must be the
// real weekday of that date, or the app's own "Sat, Nov 21" sits next to a screenshot that says Friday.
const FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH: Record<string, number> = { nov: 10, november: 10, dec: 11, december: 11 };
const PAT = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+(Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})\b/g;

describe("sample screenshots' weekdays", () => {
  it("match their dates in 2026", () => {
    const text = JSON.stringify([manifest, acts]);
    let checked = 0;
    for (const [, weekday, month, day] of text.matchAll(PAT)) {
      const real = FULL[new Date(2026, MONTH[month.toLowerCase()], Number(day)).getDay()];
      expect(real.startsWith(weekday), `${weekday}, ${month} ${day}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(10);
  });
});
