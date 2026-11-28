import { describe, expect, it } from "vitest";
import { detect, type DetectInput } from "./detect";
/// <reference types="vite/client" />

// docs/PRO-BAR.md fix B1: no button may promise something Shots cannot do. Shots opens drafts; the person sends.
const FORBIDDEN = /^(pay|send|book)\b/i;

const labels = (s: { cta: string; confirm: { button: string } }) => [s.cta, s.confirm.button];

describe("action verbs", () => {
  // The scripted flows load images, so their source is read as text here.
  it("no scripted flow's buttons start with Pay, Send or Book", () => {
    const files = import.meta.glob("./scenarios/*.ts", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
    const found = Object.values(files).flatMap((src) => [...src.matchAll(/\b(?:cta|button): "([^"]+)"/g)].map((m) => m[1]));
    expect(found.length).toBeGreaterThan(5);
    for (const l of found) expect(l, l).not.toMatch(FORBIDDEN);
  });
  it("no detected draft's buttons start with Pay, Send or Book", () => {
    const now = new Date("2026-11-15T12:00:00-08:00");
    const inputs: DetectInput[] = [
      { id: "a", title: "Mom asks for pizza", summary: "Mom texts asking you to order pizza for tonight.", text: "Mom. Can you order pizza for tonight?", room: "chats", dates: [], savedAt: "2026-11-15T17:02:00-08:00", image: null },
      { id: "b", title: "Energy bill", summary: "Willow Grid Energy shows $51.30 due Friday, November 21.", text: "WILLOW GRID ENERGY amount due $51.30 due Nov 21", room: "money", dates: [{ when: "2026-11-21", what: "Bill due", confident: true }], savedAt: "2026-11-14T10:00:00-08:00", amount: "$51.30", image: null },
    ];
    for (const input of inputs) {
      const act = detect(input, now);
      if (act) for (const l of labels(act)) expect(l, l).not.toMatch(FORBIDDEN);
    }
  });
});
