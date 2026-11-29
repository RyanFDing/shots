import { Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { KeeperFace, radius, shadow, text, usePalette } from "@/design/psst";

// Starter questions for the sample screenshots. Demo builds only: a real library gets questions built from its own screenshots.
export { DEMO_STARTERS } from "./starters";

const WEB = process.env.EXPO_OS === "web";

function Chevron({ color }: { color: string }) {
  return (
    <Svg aria-hidden width={16} height={16} viewBox="0 0 16 16" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Path d="m6 3.5 4.5 4.5L6 12.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// `starters` are questions this library can answer; three show as rows. With none, no suggestions show.
export function EmptyAsk({ starters, onPick, showSuggestions }: { starters: string[]; onPick: (q: string) => void; showSuggestions: boolean }) {
  const p = usePalette();
  const rows = starters.slice(0, 3);
  return (
    <View style={{ gap: 24, flexGrow: 1 }}>
      <View style={{ gap: 8 }}>
        <Text maxFontSizeMultiplier={1.67} accessibilityRole="header" aria-level={1} style={[text.headline, { color: p.ink }]}>
          Ask about your screenshots
        </Text>
        <Text style={[text.body, { color: p.ink2 }]}>Every answer shows the screenshot it came from.</Text>
      </View>
      {showSuggestions && rows.length > 0 ? (
        <View style={{ backgroundColor: p.white, borderRadius: radius.md, boxShadow: shadow.low, overflow: "hidden" }}>
          {rows.map((q, i) => (
            <Pressable
              key={q}
              accessibilityRole="button"
              onPress={() => onPick(q)}
              style={({ pressed }) => ({ minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderTopWidth: i === 0 ? 0 : 1, borderColor: p.hair, backgroundColor: pressed ? p.fill : "transparent" })}
            >
              <Text style={[text.body, { color: p.ink, flex: 1 }]}>{q}</Text>
              <Chevron color={p.ink3} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// The keeper line and the count, sitting right above the composer.
export function CountLine({ count }: { count: number | undefined }) {
  const p = usePalette();
  if (count === undefined) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 12 }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <KeeperFace id="murmur" size={WEB ? 36 : 40} />
      </View>
      <Text maxFontSizeMultiplier={2} style={[text.body, { color: p.ink2, flex: 1 }]}>
        {count === 0 ? "Nothing to ask about yet." : `${count} ${count === 1 ? "screenshot" : "screenshots"} brought in. Answers come ${count === 1 ? "only from it" : "only from these"}.`}
      </Text>
    </View>
  );
}
