import { describe, expect, test, vi } from "vitest";
import { isTypingTarget } from "./route-focus.web";

vi.mock("expo-router", () => ({ usePathname: () => "/" }));
vi.mock("react", () => ({ useEffect: () => undefined, useRef: () => ({ current: true }) }));

describe("isTypingTarget", () => {
  test("fields and editable content", () => {
    expect(isTypingTarget({ tagName: "INPUT" })).toBe(true);
    expect(isTypingTarget({ tagName: "TEXTAREA" })).toBe(true);
    expect(isTypingTarget({ tagName: "DIV", isContentEditable: true })).toBe(true);
  });
  test("buttons, body and nothing", () => {
    expect(isTypingTarget({ tagName: "BUTTON" })).toBe(false);
    expect(isTypingTarget({ tagName: "BODY" })).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
