import { textScale } from "@/design/psst";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

export function LoadingView({ label }: { label: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        <ActivityIndicator />
      </View>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function MessageView({
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  return (
    <View style={styles.center}>
      {/* Full-screen and replaces whatever was there, so announce the message (not the buttons) and make the title the
          screen's heading (lane S3). */}
      <View accessibilityRole="alert" style={{ alignItems: "center", gap: 12 }}>
        <Text style={styles.title} accessibilityRole="header" aria-level={1}>
          {title}
        </Text>
        {body ? <Text style={styles.muted}>{body}</Text> : null}
      </View>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
      {secondaryLabel && onSecondary ? (
        <Pressable accessibilityRole="button" onPress={onSecondary} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={[styles.muted, { textDecorationLine: "underline" }]}>{secondaryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.buttonDim]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  title: { fontSize: Math.round(20 * textScale), fontWeight: "600", textAlign: "center" },
  muted: { fontSize: Math.round(15 * textScale), color: "#666", textAlign: "center" },
  button: {
    backgroundColor: "#3D5AFE",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: "center",
    alignSelf: "stretch",
  },
  buttonDim: { opacity: 0.6 },
  buttonText: { color: "white", fontSize: Math.round(17 * textScale), fontWeight: "600" },
});
