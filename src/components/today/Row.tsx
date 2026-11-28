import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { text, usePalette } from "@/design/psst";
import { useBigText } from "@/lib/bigText";
import { Chip, TextButton } from "./Buttons";

export type RowMenuItem = { label: string; onPress: () => void };

// One Today row: thumbnail · title · subtitle · one visible verb chip · "⋯" (docs/PRO-BAR.md fix M1: buttons only, no swipes).
// The "⋯" opens "Not today" and the other actions: a native sheet where `nativeMenu` is given, otherwise a short list under the row.
export function Row({
  thumb,
  title,
  subtitle,
  chip,
  trailing,
  onOpen,
  menu,
  nativeMenu,
}: {
  thumb: ReactNode;
  title: string;
  subtitle: string;
  chip?: { label: string; a11yLabel: string; onPress: () => void };
  trailing?: ReactNode;
  onOpen: () => void;
  menu: RowMenuItem[];
  nativeMenu?: () => void;
}) {
  const p = usePalette();
  const big = useBigText();
  const [open, setOpen] = useState(false);
  const native = process.env.EXPO_OS !== "web" && nativeMenu;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: p.hair }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 64, paddingVertical: 8 }}>
        {thumb}
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${title}`} onPress={onOpen} onLongPress={nativeMenu} style={{ flex: 1, minWidth: 140, gap: 2 }}>
          <Text numberOfLines={big ? undefined : 2} style={[text.bodyBold, { color: p.ink }]}>{title}</Text>
          <Text numberOfLines={big ? undefined : 2} style={[text.caption, { color: p.ink2 }]}>{subtitle}</Text>
        </Pressable>
        {trailing}
        {chip && !big ? <Chip label={chip.label} a11yLabel={chip.a11yLabel} onPress={chip.onPress} /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More for ${title}`}
          accessibilityState={{ expanded: open }}
          onPress={() => (native ? nativeMenu() : setOpen((v) => !v))}
          style={({ pressed }) => ({ width: 36, height: 40, borderRadius: 18, marginRight: -6, alignItems: "center", justifyContent: "center", backgroundColor: pressed || open ? p.fill : "transparent" })}
        >
          <Text style={[text.bodyBold, { color: p.ink2, fontSize: 20, lineHeight: 22 }]}>{"⋯"}</Text>
        </Pressable>
      </View>
      {chip && big ? (
        <View style={{ alignSelf: "flex-start", paddingBottom: 8 }}>
          <Chip label={chip.label} a11yLabel={chip.a11yLabel} onPress={chip.onPress} />
        </View>
      ) : null}
      {open && !native ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, paddingBottom: 8 }}>
          {menu.map((m) => (
            <TextButton
              key={m.label}
              label={m.label}
              align="flex-start"
              onPress={() => {
                setOpen(false);
                m.onPress();
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
