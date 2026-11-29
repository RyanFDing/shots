import { describe, expect, it } from "vitest";
import manifest from "../../../demo-screenshots/manifest.json";
import { DEMO_STARTERS } from "./starters";
import { searchSamples, sampleAnswerText, dueThisWeek, isFlightDelayQuestion, isMomPizzaQuestion } from "./sampleSearch";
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
    expect(searchSamples("when do I fly", rows)?.id).toBe("14-boarding-pass");
    expect(searchSamples("When is the class?", rows)?.id).toBe("01-pottery-flyer");
  });
  it("quotes a chat's own words, so the password is in the answer", () => {
    expect(sampleAnswerText(searchSamples("wifi password", rows)!)).toContain("maple-sun-84");
  });
  it("sends questions about Mom's pizza text to the drafted reply, and no starter or chip there", () => {
    for (const q of ["pizza", "What did Mom ask?", "what pizza does mom want"]) expect(isMomPizzaQuestion(q), q).toBe(true);
    for (const q of [...DEMO_STARTERS, ...chips, "What's the Wi-Fi password?", "momentum"]) expect(isMomPizzaQuestion(q), q).toBe(false);
  });
  it("sends questions about the late NW 88 to that flight, not the Skyloom pass", () => {
    for (const q of ["is my flight delayed", "Is the flight running late?", "NW 88", "EU 261 compensation"]) expect(isFlightDelayQuestion(q), q).toBe(true);
    for (const q of [...DEMO_STARTERS, ...chips, "when do I fly", "What's on my boarding pass?", "is the rent late", "Is my Skyloom flight late?"]) expect(isFlightDelayQuestion(q), q).toBe(false);
  });
  it("says so when a question is not in the samples, rather than guessing", () => {
    expect(searchSamples("What is my passport number?", rows)).toBeNull();
    expect(searchSamples("hello", rows)).toBeNull();
  });
});

describe("what's due this week, in the sample", () => {
  it("lists every deadline within 7 days of the sample day, soonest first", async () => {
    const manifest = (await import("../../../demo-screenshots/manifest.json")).default as { file: string; title: string; dates: { when: string; what: string; confident: boolean }[] }[];
    const rows = manifest.map((m) => ({ id: m.file, title: m.title, dates: m.dates }));
    const due = dueThisWeek("What's due this week?", rows)!;
    expect(due.items.map((d) => d.what)).toContain("Pottery class sign-up closes");
    expect(due.items.map((d) => d.what)).toContain("Willow Grid Energy bill due");
    expect(due.items.every((d) => d.when.slice(0, 10) >= "2026-11-15" && d.when.slice(0, 10) < "2026-11-22")).toBe(true);
    expect(dueThisWeek("What's the Wi-Fi password?", rows)).toBeNull();
  });
});
