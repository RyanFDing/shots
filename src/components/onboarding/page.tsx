import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { router } from "expo-router";
import { Keeper, KEEPER_IDS, radius, text, textScale, usePalette } from "@/design/psst";

const WEB = process.env.EXPO_OS === "web";

const welcomeTitle = { ...text.headline, fontSize: Math.round(38 * textScale), lineHeight: Math.round(41 * textScale), letterSpacing: -0.76 };

// The content scrolls when it is taller than the screen (small phones, larger text); the footer stays in reach.
export function Page({ children, header, footer }: { children: React.ReactNode; header?: React.ReactNode; footer?: React.ReactNode }) {
  const p = usePalette();
  const wide = useWindowDimensions().width > 600;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.paper, paddingHorizontal: 16, paddingBottom: 8 }}>
      {header}
      {/* On a laptop the block sits in the middle of the window instead of hanging from the top (CRITIC.md desktop pass 3). */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={WEB ? { flexGrow: 1, alignItems: "center", justifyContent: wide ? "center" : "flex-start" } : { flexGrow: 1 }} showsVerticalScrollIndicator={false} bounces={false}>
        {WEB ? (
          // On the web the actions follow the content inside one centred 400px column, so no screen has a hole between them.
          <View style={{ width: "100%", maxWidth: 400, paddingTop: 24, paddingBottom: 24, gap: 24 }}>
            {children}
            {footer}
          </View>
        ) : (
          children
        )}
      </ScrollView>
      {WEB ? null : footer}
    </SafeAreaView>
  );
}

export function Headline({ children, large }: { children: React.ReactNode; large?: boolean }) {
  const p = usePalette();
  return (
    <Text maxFontSizeMultiplier={1.67} accessibilityRole="header" aria-level={1} style={[large ? welcomeTitle : text.headline, { color: p.ink }]}>
      {children}
    </Text>
  );
}

export function Lead({ children }: { children: React.ReactNode }) {
  const p = usePalette();
  return <Text style={[text.lead, { color: p.ink2 }]}>{children}</Text>;
}

export function Footnote({ children }: { children: React.ReactNode }) {
  const p = usePalette();
  return <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{children}</Text>;
}

export function Tick() {
  const p = usePalette();
  return (
    <Svg aria-hidden width={20} height={20} viewBox="0 0 20 20">
      <Path d="M4 10.5 L8.2 14.5 L16 5.5" stroke={p.ink} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// The four keepers standing on one ground line.
export function KeeperRow({ muted, size }: { muted?: boolean; size: number }) {
  const p = usePalette();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 4 }}>
        {KEEPER_IDS.map((id) => (
          <Keeper key={id} id={id} size={size} muted={muted} />
        ))}
      </View>
      <View style={{ height: 2, backgroundColor: p.ink, marginTop: -size * 0.075 }} />
    </View>
  );
}

// The 40px circle × that dismisses a sheet-like page (same look as Settings' close).
export function CloseButton() {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/today"))}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: pressed ? p.fill2 : p.fill, alignItems: "center", justifyContent: "center" })}
    >
      <Text style={[text.bodyBold, { color: p.ink, fontSize: 20, lineHeight: 22 }]}>{"\u00d7"}</Text>
    </Pressable>
  );
}
