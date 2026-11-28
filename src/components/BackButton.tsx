import { router, useNavigation, useRoute } from "expo-router";
import { useEffect, useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, Text } from "react-native";
import Svg, { Path } from "react-native-svg";
import { fonts, usePalette } from "@/design/psst";

// The name of the screen Back goes to, read from the stack: a room or the Rooms tab is "Rooms", the Today tab is "Today".
// Anything else (a deep link with nothing behind it, Ask, Settings) is plain "Back".
function usePreviousName(): string {
  const navigation = useNavigation();
  const route = useRoute();
  const [name, setName] = useState("Back");
  // The stack's state is only current after this screen has mounted, so it is read in an effect.
  useEffect(() => {
    const state = navigation.getState();
    const at = state ? state.routes.findIndex((r) => r.key === route.key) : -1;
    const before = state && at > 0 ? state.routes[at - 1] : null;
    if (!before) return;
    /* eslint-disable react-hooks/set-state-in-effect -- shortcut: the stack state is only readable after mount */
    if (before.name.startsWith("room/")) return setName("Rooms");
    if (before.name.startsWith("(tabs)")) {
      const tabs = before.state;
      const tab = tabs?.routes[tabs.index ?? 0]?.name;
      setName(tab === "today" ? "Today" : tab === "rooms" ? "Rooms" : "Back");
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [navigation, route.key]);
  return name;
}

// A plain chevron and the previous screen's name in the native stack header. No border, no fill; a 44pt hit area.
// The header option wrapper in _layout.tsx supplies the 16px from the column edge.
export function BackButton() {
  const pal = usePalette();
  const name = usePreviousName();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name === "Back" ? "Back" : `Back to ${name}`}
      onPress={() => router.back()}
      style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 2, marginLeft: -4, paddingRight: 12, opacity: pressed ? 0.6 : 1 })}
    >
      <SymbolView
        name="chevron.left"
        size={20}
        weight="semibold"
        tintColor={pal.ink}
        fallback={
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={pal.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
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

