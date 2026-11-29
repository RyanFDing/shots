import { useEffect, type ReactNode } from "react";
import { Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { fonts, text } from "./fonts";
import { KEEPERS, mix, useKeeperColors, usePalette, type KeeperId } from "./tokens";

type ButtonProps = {
  kind: "filled" | "outline" | "text";
  label: string;
  onPress?: () => void;
  keeper?: KeeperId;
  disabled?: boolean;
  danger?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PsstButton({ kind, label, onPress, keeper, disabled = false, danger = false, style }: ButtonProps) {
  const pal = usePalette();
  const colors = useKeeperColors(keeper ?? "tock");
  const keyed = kind === "filled" && keeper !== undefined;
  // text.bodyBold carries the browser text-size scale (16px at 1x), so button labels grow with the rest (lane S3).
  const font = { fontFamily: fonts.uiBold, fontSize: text.bodyBold.fontSize, lineHeight: Math.round(text.bodyBold.fontSize * 1.375), textAlign: "center" } as const;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      // Marks the app's own buttons, which draw their own hover colour, so the page-wide hover rule skips them (docs/QA-8.md #3).
      {...(process.env.EXPO_OS === "web" ? ({ dataSet: { psst: "button" } } as object) : null)}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(state) => {
        const pressed = state.pressed;
        // A pointer over a button on the web gets the pressed colour's lighter cousin (CRITIC.md desktop pass 2).
        const hovered = (state as { hovered?: boolean }).hovered === true && !pressed;
        // One button for the whole app: 48px, radius 10, no border on filled; text on a keeper colour is always ink (pal.kl).
        const shape = { minHeight: kind === "text" ? 44 : 48, borderRadius: 10, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" } as const;
        if (kind === "text") return [shape, hovered ? { opacity: 0.75 } : null, style];
        if (kind === "outline") return [shape, { borderWidth: 1.5, borderColor: pal.hair2, backgroundColor: pressed || hovered ? pal.fill : "transparent" }, style];
        if (disabled) return [shape, { backgroundColor: pal.fill2 }, style];
        if (keyed) return [shape, { backgroundColor: pressed ? mix(colors.main, pal.kl, 0.78) : hovered ? mix(colors.main, pal.kl, 0.9) : colors.main }, style];
        return [shape, { backgroundColor: pressed ? mix(pal.ink, pal.paper, 0.82) : hovered ? mix(pal.ink, pal.paper, 0.9) : pal.ink }, style];
      }}
    >
      {({ pressed }) => {
        const color = disabled
          ? pal.ink3
          : danger
            ? pal.danger
            : kind === "filled"
              ? keyed
                ? pal.kl
                : pal.paper
              : kind === "text"
                ? pressed
                  ? pal.ink
                  : pal.ink2
                : pal.ink;
        return (
          <Text maxFontSizeMultiplier={2.6} style={[font, { color }, kind === "text" && { textDecorationLine: "underline", textDecorationColor: pal.hair2 }]}>{label}</Text>
        );
      }}
    </Pressable>
  );
}

export function Wash({ keeper, children, style }: { keeper: KeeperId; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { tint } = useKeeperColors(keeper);
  return <View style={[{ backgroundColor: tint, borderRadius: 16, padding: 16 }, style]}>{children}</View>;
}

export function SoftCard({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const pal = usePalette();
  return <View style={[{ backgroundColor: pal.fill, borderRadius: 16, padding: 16 }, style]}>{children}</View>;
}

export function Skeleton({ w, h, style }: { w: number | `${number}%`; h: number; style?: StyleProp<ViewStyle> }) {
  const pal = usePalette();
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    pulse.value = withRepeat(withTiming(0.55, { duration: 900 }), -1, true);
  }, [reduce, pulse]);
  const animated = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return <Animated.View accessibilityRole="progressbar" accessibilityLabel="Loading" style={[{ width: w, height: h, borderRadius: 8, backgroundColor: pal.fill2 }, animated, style]} />;
}

export function KeeperLine({ id, row = false, children, style }: { id: KeeperId; row?: boolean; children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { deep } = useKeeperColors(id);
  return (
    <Text maxFontSizeMultiplier={2.5} accessibilityLabel={`${KEEPERS[id].name} says: ${typeof children === "string" ? children : ""}`} style={[row ? text.voiceRow : text.voice, { color: deep }, style]}>
      {children}
    </Text>
  );
}
