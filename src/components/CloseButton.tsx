import { Pressable, Text } from "react-native";
import { radius, text, usePalette } from "@/design/psst";

// The one × close control: a 40px circle, the same look as the Settings close (settings.web.tsx).
export function CloseButton({ onPress }: { onPress: () => void }) {
  const pal = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={4} onPress={onPress} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: pressed ? pal.fill2 : pal.fill, alignItems: "center", justifyContent: "center" })}>
      <Text style={[text.bodyBold, { color: pal.ink, fontSize: 20, lineHeight: 22 }]}>{"×"}</Text>
    </Pressable>
  );
}
