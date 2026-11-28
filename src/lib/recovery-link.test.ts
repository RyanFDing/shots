import { describe, expect, it } from "vitest";
import { codeFromLink, recoveryLink } from "./recovery-link";

const code = "Ab3_-xY9Ab3_-xY9Ab3_-xY9Ab3_-xY9Ab3_-xY9Ab3";

describe("recovery links", () => {
  it("puts the code after # under the base path", () => {
    expect(recoveryLink("https://www.rding.dev", "/shots", code)).toBe(`https://www.rding.dev/shots/recover#${code}`);
    expect(recoveryLink("https://x.vercel.app", "", code)).toBe(`https://x.vercel.app/recover#${code}`);
  });
  it("reads the code from a whole link or the bare code", () => {
    expect(codeFromLink(`https://www.rding.dev/shots/recover#${code}`)).toBe(code);
    expect(codeFromLink(`  ${code} `)).toBe(code);
  });
  it("ignores things that are not a code", () => {
    expect(codeFromLink("https://www.rding.dev/shots/recover")).toBe("");
    expect(codeFromLink("hello")).toBe("");
    expect(codeFromLink("https://x/recover#<script>")).toBe("");
  });
});
