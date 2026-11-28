import { useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { FlightStatusView } from "@/components/act/FlightStatusView";
import { KeeperFace, text, usePalette } from "@/design/psst";
import { FLIGHT_UPDATES } from "@/lib/act/scenarios/flightStatus";
import { DEV_TOOLS } from "@/lib/dev-flags";
import { onlyWhen } from "@/components/dev/onlyWhen";
import { FIXTURES } from "@/lib/fixtures";
import { CloseButton } from "@/components/CloseButton";

const close = () => (router.canGoBack() ? router.back() : router.replace("/today"));

function FlightStatus() {
  const p = usePalette();
  // Web: Escape closes the sheet, like the × button.
  useEffect(() => {
    if (process.env.EXPO_OS !== "web") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const insets = useSafeAreaInsets();
  const { at } = useLocalSearchParams<{ at?: string }>();
  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1, backgroundColor: p.paper }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {process.env.EXPO_OS === "web" ? (
              <Text accessibilityRole="header" aria-level={1} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}>
                Live flight status
              </Text>
            ) : null}
            <KeeperFace id="tock" size={32} />
            <Text style={[text.caption, { color: p.ink2 }]}>Live flight status</Text>
          </View>
          <CloseButton onPress={close} />
        </View>
        <FlightStatusView onClose={close} startAt={DEV_TOOLS && at ? Math.max(0, Math.min(FLIGHT_UPDATES.length - 1, Number(at) || 0)) : 0} />
      </ScrollView>
    </SafeAreaView>
  );
}

export default onlyWhen(FIXTURES, FlightStatus);
