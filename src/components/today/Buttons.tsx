import { Pressable, Text } from "react-native";
import { fonts, PsstButton, radius, text, usePalette, type KeeperId } from "@/design/psst";

// Today's three button shapes: a 48px primary, a plain text secondary (no grey slab) and a 32px verb chip.
// The same button as PsstButton (one implementation): 48px, radius 10, ink text on a keeper colour in light and dark.
export function PrimaryButton({ label, keeper, onPress }: { label: string; keeper?: KeeperId; onPress: () => void }) {
  return <PsstButton kind="filled" label={label} keeper={keeper} onPress={onPress} />;
}

export function TextButton({ label, onPress, a11yLabel, align = "center", muted = false }: { label: string; onPress: () => void; a11yLabel?: string; align?: "center" | "flex-start"; muted?: boolean }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: 44, alignSelf: align, justifyContent: "center", paddingHorizontal: 16, opacity: pressed ? 0.6 : 1 })}
    >
      <Text maxFontSizeMultiplier={2.6} style={[text.bodyBold, { textAlign: "center", color: muted ? p.ink2 : p.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, a11yLabel, onPress }: { label: string; a11yLabel?: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => ({ height: 32, maxWidth: 104, flexShrink: 0, borderRadius: radius.pill, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? p.fill2 : p.fill })}
    >
      <Text maxFontSizeMultiplier={1.6} numberOfLines={1} style={[text.caption, { fontFamily: fonts.uiBold, color: p.ink }]}>{label}</Text>
    </Pressable>
  );
}
