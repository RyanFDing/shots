import { router } from "expo-router";
import { useEffect } from "react";

// Web: Escape closes a route sheet, like its × button. Does nothing on the iPhone.
export function useEscapeClose(close: () => void = () => (router.canGoBack() ? router.back() : router.replace("/today"))) {
  useEffect(() => {
    if (process.env.EXPO_OS !== "web") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);
}
