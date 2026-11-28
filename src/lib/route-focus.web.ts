import { usePathname } from "expo-router";
import { useEffect, useRef } from "react";

// True when the person is typing somewhere: moving focus then would pull it out from under them.
export function isTypingTarget(el: { tagName?: string; isContentEditable?: boolean } | null | undefined): boolean {
  const tag = el?.tagName?.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || el?.isContentEditable === true;
}

// Moves focus to the visible screen's h1, unless the person is typing in a field.
export function focusScreenHeading() {
  // They clicked into a field since the change (the Ask composer, say): leave focus where they put it.
  if (isTypingTarget(document.activeElement as HTMLElement | null)) return;
  const headings = Array.from(document.querySelectorAll<HTMLElement>('h1, [role="heading"][aria-level="1"]'));
  // Earlier screens in the stack stay in the page, hidden; the new screen's heading is the last visible one.
  const target = headings.reverse().find((h) => h.offsetParent !== null && h.getClientRects().length > 0);
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

// After a navigation, keyboard and screen-reader focus moves to the new screen's heading, so a keyboard user doesn't
// start again from the top of the page (docs/A11Y-2.md). Not on the first load: the browser starts at the top anyway.
export function useRouteFocus() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(focusScreenHeading, 350);
    return () => clearTimeout(timer);
  }, [pathname]);
}
