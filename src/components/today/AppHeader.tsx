import { router } from "expo-router";
import { useEffect, useState } from "react";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { SymbolView } from "expo-symbols";
import { AccessibilityInfo, Platform, Pressable, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { text, usePalette } from "@/design/psst";

// The "shots." wordmark and the Settings button. Today shows it everywhere; on the web, Rooms and Ask show it too, so every
// tab starts the same way at the same height (CRITIC.md desktop pass 2).
export function AppHeader() {
  const p = usePalette();
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setSolid, () => undefined);
  }, []);
  const glass = !solid && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  const icon = (
    <SymbolView
      name="gearshape"
      size={20}
      tintColor={p.ink}
      fallback={
        <Svg aria-hidden width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={p.ink} strokeWidth={1.8} strokeLinecap="round">
          <Path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
          <Circle cx={16} cy={8} r={2.4} />
          <Circle cx={8} cy={16} r={2.4} />
        </Svg>
      }
    />
  );
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      onPress={() => router.push("/settings")}
      style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
    >
      {icon}
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <Text allowFontScaling={false} style={[text.headline, { fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: p.ink }]}>
        shots.
      </Text>
      {glass ? (
        <GlassView isInteractive style={{ width: 40, height: 40, borderRadius: 20 }}>
          {button}
        </GlassView>
      ) : (
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: p.fill }}>{button}</View>
      )}
    </View>
  );
}

