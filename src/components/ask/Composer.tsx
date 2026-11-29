import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { radius, shadow, text, usePalette } from "@/design/psst";

const WEB = process.env.EXPO_OS === "web";
const PLACEHOLDER = "Ask Murmur anything…";

// The arrow is drawn, not an SF Symbol, so the web shows it too.
function ArrowUp({ color }: { color: string }) {
  return (
    <Svg aria-hidden width={16} height={16} viewBox="0 0 16 16" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// A 48px field (radius 24) with the 32px send button inside it on the right. The placeholder is drawn as a Text so it can
// be in the keeper's voice while what the person types stays in body type.
export function Composer({ value, onChange, onSend, busy }: { value: string; onChange: (v: string) => void; onSend: () => void; busy: boolean }) {
  const p = usePalette();
  const [focused, setFocused] = useState(false);
  const ready = value.trim().length > 0 && !busy;
  const glass = !WEB && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  const Shell = glass ? GlassView : View;
  return (
    <Shell
      {...(glass ? { glassEffectStyle: "regular" as const, isInteractive: true } : {})}
      style={[
        { marginHorizontal: 16, marginBottom: 8, height: 48, borderRadius: radius.lg, flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 8, gap: 8 },
        glass ? null : { backgroundColor: p.white, borderWidth: 1, borderColor: focused ? p.ink2 : p.hair2, boxShadow: focused ? "0 0 0 2px " + p.ink2 : shadow.low },
      ]}
    >
      <View style={{ flex: 1, height: 48, justifyContent: "center" }}>
        {value.length === 0 ? (
          <Text pointerEvents="none" numberOfLines={1} maxFontSizeMultiplier={1.4} style={[text.body, { position: "absolute", left: 0, right: 0, color: p.ink2 }]}>
            {PLACEHOLDER}
          </Text>
        ) : null}
        <TextInput
          style={[text.body, { color: p.ink, height: 48, paddingVertical: 0 }, WEB ? ({ outlineStyle: "none" } as object) : null]}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel="Ask about a screenshot"
          maxLength={500}
          returnKeyType="send"
          enterKeyHint="send"
          onSubmitEditing={onSend}
          submitBehavior="submit"
          // react-native-web blurs a single-line input on submit unless told not to; keep typing in place (QA-4 #3).
          blurOnSubmit={false}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ask this question"
        accessibilityState={{ disabled: !ready }}
        disabled={!ready}
        onPress={onSend}
        hitSlop={6}
        style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 16, backgroundColor: p.ink, alignItems: "center", justifyContent: "center", opacity: ready ? (pressed ? 0.8 : 1) : 0.25 })}
      >
        <ArrowUp color={p.paper} />
      </Pressable>
    </Shell>
  );
}
