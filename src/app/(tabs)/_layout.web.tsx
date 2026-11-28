import { Tabs } from "expo-router/tabs";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { fonts, usePalette } from "@/design/psst";

// Web tabs: a bottom bar like the iPhone's, because NativeTabs on the web draws a pill row at the top that
// covers screen titles (docs/AUDIT.md W7). SF Symbols do not exist on the web, so the icons are drawn here.
// Notes and You stay hidden, as on iPhone.

type IconProps = { color: string; focused: boolean };

function SunIcon({ color, focused }: IconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Circle cx={12} cy={12} r={4.2} stroke={color} strokeWidth={1.8} fill={focused ? color : "none"} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <Path key={a} d="M12 2.6v2.6" stroke={color} strokeWidth={1.8} strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
      ))}
    </Svg>
  );
}

function GridIcon({ color, focused }: IconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden>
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
    <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" fill={focused ? color : "none"} />
      <Path d="M10 8a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4" stroke={focused ? "transparent" : color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export default function TabsLayoutWeb() {
  const pal = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Always under the icon: the bar sits in a phone-width column even on a wide window (WebFrame).
        tabBarLabelPosition: "below-icon",
        tabBarActiveTintColor: pal.ink,
        tabBarInactiveTintColor: pal.ink2,
        tabBarStyle: { backgroundColor: pal.paper, borderTopColor: pal.hair },
        tabBarLabelStyle: { fontFamily: fonts.uiBold, fontSize: 11, lineHeight: 15 },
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
