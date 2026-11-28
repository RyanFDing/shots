import { Pressable, Text, View } from "react-native";
import { fonts, usePalette } from "@/design/psst";
import { leaveSampleMode, NO_BACKEND, SAMPLE_MODE } from "@/lib/sample-mode";

// One thin line above every screen in web sample mode, so nobody mistakes the fictional screenshots for theirs.
// It also names the sample's own day: the readings are fixed on Sun, Nov 15, so "due Friday" means Nov 20.
export function SampleBanner() {
  const p = usePalette();
  if (!SAMPLE_MODE) return null;
  return (
    <View
      accessibilityRole="summary"
      style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 7, backgroundColor: p.ink }}
    >
      <Text style={{ fontFamily: fonts.uiBold, fontSize: 13, color: p.paper }}>Sample screenshots · it&apos;s Sun, Nov 15 in here</Text>
      {NO_BACKEND ? null : (
        <Pressable accessibilityRole="button" onPress={leaveSampleMode} hitSlop={10}>
          <Text style={{ fontFamily: fonts.uiBold, fontSize: 13, color: p.paper, textDecorationLine: "underline" }}>Use your own</Text>
        </Pressable>
      )}
    </View>
  );
}
