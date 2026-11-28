import { describe, expect, it } from "vitest";
import manifest from "../../../demo-screenshots/manifest.json";
import { DEMO_STARTERS } from "./starters";
import { searchSamples, sampleAnswerText } from "./sampleSearch";
import { suggestionsFrom } from "./suggestions";

const rows = manifest.map((m) => ({ id: m.file.slice(4, -4), room: m.room, title: m.title, summary: m.summary, text: m.text, reason: m.reason }));
const chips = suggestionsFrom(manifest.map((m) => ({ id: m.file.slice(4, -4), title: m.title, importance: m.importance, dates: m.dates }))).map((s) => s.question);

describe("sample-mode Ask", () => {
  it("answers every starter and every suggestion chip from a sample screenshot", () => {
    for (const q of [...DEMO_STARTERS, ...chips]) expect(searchSamples(q, rows), q).not.toBeNull();
  });
  it("finds the right screenshot for the starters", () => {
    expect(searchSamples("What's the Wi-Fi password?", rows)?.id).toBe("08-wifi-chat");
    expect(searchSamples("What's on my boarding pass?", rows)?.id).toBe("14-boarding-pass");
    expect(searchSamples("What was that recipe?", rows)?.id).toBe("18-miso-pasta");
    expect(searchSamples("When does the pottery sign-up close?", rows)?.id).toBe("01-pottery-flyer");
  });
  it("quotes a chat's own words, so the password is in the answer", () => {
    expect(sampleAnswerText(searchSamples("wifi password", rows)!)).toContain("maple-sun-84");
  });
  it("says so when a question is not in the samples, rather than guessing", () => {
    expect(searchSamples("What is my passport number?", rows)).toBeNull();
    expect(searchSamples("hello", rows)).toBeNull();
  });
});
