import { router, useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";

const back = () => (router.canGoBack() ? router.back() : router.replace("/today"));

// Web: Escape closes a route sheet, like its × button. Does nothing on the iPhone.
// Screens under a sheet stay mounted, so only the focused screen listens, and not while a modal (the zoom, the
// Move sheet) is open on top of it: that one closes first (docs/REVIEW-4.md H1). One Escape closes one layer.
export function useEscapeClose(close: () => void = back) {
  const focused = useIsFocused();
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  }, [close]);
  useEffect(() => {
    if (process.env.EXPO_OS !== "web" || !focused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      latest.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [focused]);
}
