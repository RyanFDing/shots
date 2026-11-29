import { Image } from "expo-image";
import { Image as NativeImage, Text, View } from "react-native";
import { fonts, radius, usePalette } from "@/design/psst";

// A screenshot thumbnail on tokens: hair border, radius 10 (hero) or 6 (rows). The sticker look is for the other screens.
export function Thumb({ uri, title, width, height, round = radius.sm }: { uri: string | number | null; title: string; width: number; height: number; round?: number }) {
  const p = usePalette();
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={title}
      style={{ width, height, borderRadius: round, overflow: "hidden", backgroundColor: p.white, borderWidth: 1, borderColor: p.hair }}
    >
      {typeof uri === "string" ? (
        <Image source={{ uri }} accessibilityLabel="" contentFit="cover" contentPosition="top" style={{ flex: 1 }} />
      ) : uri !== null ? (
        <NativeImage source={uri} resizeMode="cover" style={{ position: "absolute", top: 0, left: 0, width, height: width * 2.17 }} />
      ) : (
        <View style={{ flex: 1, padding: width / 10, justifyContent: "center", gap: 4 }}>
          <Text numberOfLines={4} style={{ fontFamily: fonts.uiBold, fontSize: Math.max(10, width / 8), lineHeight: Math.max(13, width / 6), color: p.ink }}>{title}</Text>
          <View style={{ height: 3, width: "80%", borderRadius: 2, backgroundColor: p.fill2 }} />
        </View>
      )}
    </View>
  );
}
