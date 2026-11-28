import { describe, expect, it } from "vitest";
import manifest from "../../../demo-screenshots/manifest.json";
import { askNext } from "./askNext";
import { sampleAmount, sampleNextAnswer } from "./sampleNext";

type Item = { file: string; title: string; dates: { when: string; what: string; confident: boolean }[] };

// Every "Ask next" chip the sample offers, for every sample screenshot, has an answer (docs/QA-2.md #2).
describe("sample Ask next chips", () => {
  for (const item of manifest as Item[]) {
    const id = item.file.slice(4).replace(/\.png$/, "");
    it(`${id}: every follow-up answers`, () => {
      const shot = { _id: id, title: item.title, amount: sampleAmount(id), dates: item.dates };
      const chips = askNext(shot, null, false);
      expect(chips.length).toBeGreaterThan(0);
      for (const c of chips) expect(sampleNextAnswer(c.question, id), c.question).toBeTruthy();
    });
  }
  it("knows both id forms", () => {
    expect(sampleNextAnswer("What else does it say?", "demo-08")).toContain("maple-sun-84");
    expect(sampleNextAnswer("What else does it say?", "08-wifi-chat")).toContain("maple-sun-84");
  });
});
