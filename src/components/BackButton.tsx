import { router, useNavigation, useRoute } from "expo-router";
import { useEffect, useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, Text } from "react-native";
import Svg, { Path } from "react-native-svg";
import { ROOM_LABEL } from "@/components/rooms/RoomsParts";
import { fonts, usePalette } from "@/design/psst";

// The name of the screen Back goes to, read from the stack: a room by its name, the Rooms tab "Rooms", the Today tab "Today".
// Opened cold (a link from a calendar event, a refresh) there is nothing behind the screen, so Back goes to the
// natural parent instead: a room goes to Rooms, a screenshot to Today. Anything else is plain "Back".
type Target = { name: string; href: "/rooms" | "/today" | "/" };
const coldTarget = (route: string): Target =>
  route.startsWith("room/") ? { name: "Rooms", href: "/rooms" } : route.startsWith("shot/") ? { name: "Today", href: "/today" } : { name: "Back", href: "/" };

function usePreviousName(): string {
  const navigation = useNavigation();
  const route = useRoute();
  const [name, setName] = useState(() => coldTarget(route.name).name);
  // The stack's state is only current after this screen has mounted, so it is read in an effect.
  useEffect(() => {
    const state = navigation.getState();
    const at = state ? state.routes.findIndex((r) => r.key === route.key) : -1;
    const before = state && at > 0 ? state.routes[at - 1] : null;
    if (!before) return;
    /* eslint-disable react-hooks/set-state-in-effect -- shortcut: the stack state is only readable after mount */
    // Back from a screenshot opened in a room goes to that room, so it says the room's name.
    if (before.name.startsWith("room/")) {
      const key = (before.params as { key?: string } | undefined)?.key;
      return setName(key && Object.hasOwn(ROOM_LABEL, key) ? ROOM_LABEL[key as keyof typeof ROOM_LABEL] : key === "unsorted" ? "Unsorted" : "Back");
    }
    if (before.name.startsWith("(tabs)")) {
      const tabs = before.state;
      const tab = tabs?.routes[tabs.index ?? 0]?.name;
      return setName(tab === "today" ? "Today" : tab === "rooms" ? "Rooms" : "Back");
    }
    setName("Back");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [navigation, route.key]);
  return name;
}

// A plain chevron and the previous screen's name in the native stack header. No border, no fill; a 44pt hit area.
// The header option wrapper in _layout.tsx supplies the 16px from the column edge.
export function BackButton() {
  const pal = usePalette();
  const name = usePreviousName();
  const route = useRoute();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name === "Back" ? "Back" : `Back to ${name}`}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(coldTarget(route.name).href))}
      // Web: the header floats over the page, so a paper pill keeps the label readable over a scrolled screenshot (QA-5 #5).
      // The extra left padding is taken back by the margin, so the chevron stays where it was.
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        marginLeft: process.env.EXPO_OS === "web" ? -12 : -4,
        paddingLeft: process.env.EXPO_OS === "web" ? 8 : 0,
        paddingRight: 12,
        borderRadius: 22,
        backgroundColor: process.env.EXPO_OS === "web" ? pal.paper : undefined,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <SymbolView
        name="chevron.left"
        size={20}
        weight="semibold"
        tintColor={pal.ink}
        fallback={
          <Svg aria-hidden width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={pal.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M15 5l-7 7 7 7" />
          </Svg>
        }
      />
      <Text maxFontSizeMultiplier={1.6} style={{ fontFamily: fonts.uiBold, fontSize: 16, lineHeight: 20, color: pal.ink }}>
        {name}
      </Text>
    </Pressable>
  );
}

