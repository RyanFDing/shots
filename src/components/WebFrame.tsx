import { usePathname } from "expo-router";
import { useEffect } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { usePalette } from "@/design/psst";

// On a wide browser window the app sits in a phone-width column in the middle, the way it was designed,
// instead of stretching every card across the screen. Phones and the iPhone app are unaffected.
const COLUMN = 560;

export function WebFrame({ children }: { children: React.ReactNode }) {
  const p = usePalette();
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const wide = Platform.OS === "web" && width > COLUMN + 40;
  // The margins are most of a laptop window: a mouse wheel there scrolls the column, as it would on any web page
  // (CRITIC.md desktop pass 1). Passive, and only for wheel events outside the column.
  useEffect(() => {
    if (!wide) return;
    const onWheel = (e: WheelEvent) => {
      const main = document.querySelector<HTMLElement>('[role="main"]');
      if (!main || main.contains(e.target as Node)) return;
      const box = main.getBoundingClientRect();
      // The middle of the column, not the pointer's height: at the banner, the tab bar or a sticky footer the point would
      // land on something that doesn't scroll (docs/QA-8.md #2).
      let el = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) as HTMLElement | null;
      while (el && el !== main) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) return el.scrollBy({ top: e.deltaY });
        el = el.parentElement;
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [wide]);
  if (Platform.OS !== "web") return <>{children}</>;
  // The app's one <main> landmark on the web, at phone width too.
  if (width <= COLUMN + 40)
    return (
      <View role="main" style={{ flex: 1 }}>
        {children}
      </View>
    );
  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      {/* Welcome is a page, not an app screen, so it has no phone-like edges (CRITIC.md desktop pass 3). */}
      <View role="main" style={{ flex: 1, width: "100%", maxWidth: COLUMN, alignSelf: "center", backgroundColor: p.paper, borderLeftWidth: pathname === "/welcome" ? 0 : 1, borderRightWidth: pathname === "/welcome" ? 0 : 1, borderColor: p.hair, overflow: "hidden" }}>
        {children}
      </View>
    </View>
  );
}
