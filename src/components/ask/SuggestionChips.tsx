import { Pressable, ScrollView, Text } from "react-native";
import { radius, text, usePalette } from "@/design/psst";
import type { Suggestion } from "./suggestions";

const WEB = process.env.EXPO_OS === "web";

// One row that scrolls sideways: 16px in front, 16px behind, and chips that never shrink, so no question is cut mid-word.
export function SuggestionChips({ items, onPick }: { items: Suggestion[]; onPick: (q: string) => void }) {
  const p = usePalette();
  if (items.length === 0) return null;
  return (
    <ScrollView style={[{ flexGrow: 0, flexShrink: 0 }, WEB ? ({ maskImage: "linear-gradient(to right, black calc(100% - 28px), transparent)" } as object) : null]} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingLeft: 16, paddingRight: 32, paddingBottom: 8 }}>
      {items.map((c, i) => (
        <Pressable
          key={c.question}
          accessibilityRole="button"
          accessibilityLabel={`Ask: ${c.question}`}
          onPress={() => onPick(c.question)}
          style={({ pressed }) => ({
            flexShrink: 0,
            minHeight: 40,
            justifyContent: "center",
            paddingHorizontal: 14,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: i === 0 ? p.ink : p.hair2,
            backgroundColor: i === 0 ? p.ink : p.white,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text maxFontSizeMultiplier={1.4} style={[text.body, { color: i === 0 ? p.paper : p.ink, flexShrink: 0 }]}>
            {c.question}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
