import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { useFonts } from "expo-font";
import { useWindowDimensions, type TextStyle } from "react-native";

import { ShantellSans_500Medium } from "./shantell";
import { webTextScale } from "./textScale";

export const fonts = {
  display: "Fraunces_600SemiBold",
  ui: "Figtree_500Medium",
  // "Bold" UI text is SemiBold 600 (docs/PRO-BAR.md: weight 700 is retired for UI text).
  uiBold: "Figtree_600SemiBold",
  uiSemi: "Figtree_600SemiBold",
  voice: "ShantellSans_500Medium",
} as const;

export function usePsstFonts() {
  const [loaded] = useFonts({ Fraunces_600SemiBold, Figtree_500Medium, Figtree_600SemiBold, ShantellSans_500Medium });
  return loaded;
}

// Web: the browser's own text-size setting (the root font size, 16px by default) scales the type scale below, since
// react-native-web writes sizes in px, which that setting doesn't touch (docs/A11Y-2.md m5). Up only, at most 2x, read
// once at load. Sizes written inline outside this scale don't follow it (the web tab labels read SCALE themselves).
// shortcut: a changed setting applies on the next load; switch the scale to rem if live changes ever matter.
// Exported so a layout can give big text more room (Rooms stacks its tiles above 1.4x).
export const SCALE =
  process.env.EXPO_OS === "web" && typeof document !== "undefined" ? webTextScale(parseFloat(getComputedStyle(document.documentElement).fontSize)) : 1;
// How big the person's text is, for layouts that give big text more room (1.4x and up stacks or simplifies them): the
// browser setting above on the web, the system text size on iPhone and Android, live. Font sizes don't use the native
// value: the OS scales those itself (docs/lanes/S5.md).
export function useTextScale() {
  const { fontScale } = useWindowDimensions();
  return process.env.EXPO_OS === "web" ? SCALE : fontScale;
}
const scaled = <T extends TextStyle>(t: T): T =>
  SCALE === 1 ? t : { ...t, fontSize: Math.round((t.fontSize ?? 16) * SCALE), lineHeight: t.lineHeight ? Math.round(t.lineHeight * SCALE) : undefined };

// The type scale (docs/PRO-BAR.md, "Design-token proposal"). One Fraunces headline per screen; Figtree for UI at 500
// and 600 only (700 is retired); Shantell Sans only for a keeper's own line. Phone sizes; the web column keeps them.
const BASE = {
  display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  headline: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.42 },
  // Retired size (was 25): card headlines use the one headline size now.
  headlineCard: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.42 },
  // The iPhone's Figtree screen title. The web drops it: the tab bar already names the screen.
  largeTitle: { fontFamily: fonts.uiBold, fontSize: 30, lineHeight: 34 },
  title: { fontFamily: fonts.uiBold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  lead: { fontFamily: fonts.ui, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.ui, fontSize: 16, lineHeight: 24 },
  bodyBold: { fontFamily: fonts.uiBold, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.uiBold, fontSize: 13, lineHeight: 18, letterSpacing: 0.13 },
  caption: { fontFamily: fonts.ui, fontSize: 13, lineHeight: 18 },
  tab: { fontFamily: fonts.uiBold, fontSize: 11, lineHeight: 14 },
  voice: { fontFamily: fonts.voice, fontSize: 16, lineHeight: 22 },
  voiceRow: { fontFamily: fonts.voice, fontSize: 14, lineHeight: 19 },
} satisfies Record<string, TextStyle>;

export const text = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, k === "tab" ? v : scaled(v)])) as typeof BASE;
