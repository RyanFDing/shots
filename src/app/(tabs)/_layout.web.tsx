import { Tabs } from "expo-router/tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWindowDimensions } from "react-native";
import { useEffect } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { fonts, textScale, usePalette } from "@/design/psst";

// Tab labels follow the browser text size too (lane S3); the bar grows by the extra line height.
const T = Math.min(textScale, 2);

// Web tabs: a bottom bar like the iPhone's, because NativeTabs on the web draws a pill row at the top that
// covers screen titles (docs/AUDIT.md W7). SF Symbols do not exist on the web, so the icons are drawn here.
// Notes and You stay hidden, as on iPhone.

type IconProps = { color: string; focused: boolean };

function SunIcon({ color, focused }: IconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden aria-hidden>
      <Circle cx={12} cy={12} r={4.2} stroke={color} strokeWidth={1.8} fill={focused ? color : "none"} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <Path key={a} d="M12 2.6v2.6" stroke={color} strokeWidth={1.8} strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
      ))}
    </Svg>
  );
}

function GridIcon({ color, focused }: IconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden aria-hidden>
      {[
        [3.5, 3.5],
        [13, 3.5],
        [3.5, 13],
        [13, 13],
      ].map(([x, y]) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width={7.5} height={7.5} rx={2} stroke={color} strokeWidth={1.8} fill={focused ? color : "none"} />
      ))}
    </Svg>
  );
}

function AskIcon({ color, focused }: IconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden aria-hidden>
      <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" fill={focused ? color : "none"} />
      <Path d="M10 8a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4" stroke={focused ? "transparent" : color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export default function TabsLayoutWeb() {
  // Left and Right arrows move between the tabs, as the ARIA tabs pattern expects (docs/A11Y-2.md m10). Enter or Space
  // opens one; Tab still reaches each, since they navigate like links.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const tab = document.activeElement as HTMLElement | null;
      if (tab?.getAttribute("role") !== "tab") return;
      const tabs = Array.from(tab.parentElement?.closest('[role="tablist"]')?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []);
      const i = tabs.indexOf(tab);
      if (i < 0) return;
      e.preventDefault();
      tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const pal = usePalette();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width > 600;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // On a laptop the label sits beside the icon at a readable size; a phone keeps the iPhone-style bar (CRITIC.md desktop pass 4).
        tabBarLabelPosition: wide ? "beside-icon" : "below-icon",
        tabBarActiveTintColor: pal.ink,
        tabBarInactiveTintColor: pal.ink2,
        // 56 px plus the home-indicator inset, label 11/14 SemiBold with room under it (docs/PRO-BAR.md gap 7).
        // fontWeight is set to match the family, so the browser doesn't fake a weight.
        // 56 tall plus the home-indicator inset. Each tab already pads itself by 5 on every side, so the bar adds no
        // padding of its own, or the label is squeezed to a few pixels.
        tabBarStyle: { backgroundColor: pal.paper, borderTopColor: pal.hair, height: 56 + Math.round(14 * (T - 1)) + insets.bottom, paddingTop: 0, paddingBottom: insets.bottom },
        tabBarLabelStyle: wide
          ? { fontFamily: fonts.uiSemi, fontWeight: "600", fontSize: Math.round(15 * T), lineHeight: Math.round(20 * T), marginTop: 0, marginLeft: 8 }
          : { fontFamily: fonts.uiSemi, fontWeight: "600", fontSize: Math.round(11 * T), lineHeight: Math.round(14 * T), marginTop: 2 },
        sceneStyle: { backgroundColor: pal.paper },
      }}
    >
      <Tabs.Screen name="today" options={{ title: "Today", tabBarIcon: ({ color, focused }) => <SunIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="rooms" options={{ title: "Rooms", tabBarIcon: ({ color, focused }) => <GridIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="ask" options={{ title: "Ask", tabBarIcon: ({ color, focused }) => <AskIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="notes" options={{ href: null }} />
      <Tabs.Screen name="you" options={{ href: null }} />
    </Tabs>
  );
}
