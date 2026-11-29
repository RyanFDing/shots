import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, Text, View } from "react-native";
import { text, usePalette } from "@/design/psst";

// A capsule toast with an optional Undo. Real Liquid Glass on iOS 26 when the API exists and Reduce Transparency is off;
// otherwise an opaque ink capsule (white-on-ink passes contrast). The message is announced to VoiceOver.
export function UndoToast({ message, onUndo }: { message: string; onUndo?: () => void }) {
  const p = usePalette();
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const undoRef = useRef<React.ComponentRef<typeof Pressable>>(null);
  const boxRef = useRef<React.ComponentRef<typeof View>>(null);
  const hadUndo = useRef(false);

  // Keyboard focus on the web (lane S3), only when it was actually lost to the page: the button that showed this toast
  // ("Mark as done") is gone, so focus goes to Undo; when Undo times out and disappears, to the toast's message.
  useEffect(() => {
    const had = hadUndo.current;
    hadUndo.current = !!onUndo;
    if (Platform.OS !== "web" || typeof document === "undefined" || (!onUndo && !had)) return;
    const target = onUndo ? undoRef : boxRef;
    const id = requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body) (target.current as unknown as HTMLElement | null)?.focus?.();
    });
    return () => cancelAnimationFrame(id);
  }, [onUndo]);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
    if (Platform.OS !== "ios") return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setReduceTransparency, () => undefined);
  }, [message]);

  const glass = Platform.OS === "ios" && !reduceTransparency && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  const color = glass ? p.ink : p.paper;
  const row = (
    <View style={{ flexDirection: "row", alignItems: "center", minHeight: 56, paddingHorizontal: 20, gap: 12 }}>
      <Text style={[text.body, { color, flex: 1 }]}>{message}</Text>
      {onUndo ? (
        <Pressable ref={undoRef} accessibilityRole="button" onPress={onUndo} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={[text.bodyBold, { color, textDecorationLine: "underline" }]}>Undo</Text>
        </Pressable>
      ) : null}
    </View>
  );
  // announceForAccessibility does nothing on the web, so the toast is also a live region there (docs/A11Y-2.md M1).
  return glass ? (
    <GlassView style={{ borderRadius: 28 }}>{row}</GlassView>
  ) : (
    <View ref={boxRef} tabIndex={-1} accessibilityLiveRegion="polite" role={Platform.OS === "web" ? "status" : undefined} style={{ borderRadius: 28, backgroundColor: p.ink }}>
      {row}
    </View>
  );
}
