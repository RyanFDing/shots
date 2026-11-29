import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { text, usePalette } from "@/design/psst";
import { useBigText } from "@/lib/bigText";
import { Chip, TextButton } from "./Buttons";
import { rememberCard } from "./refocus";

const WEB = process.env.EXPO_OS === "web";

// Web: one "⋯" menu open at a time, so the open one is kept here, not in each row.
let openRow: string | null = null;
const listeners = new Set<() => void>();
const setOpenRow = (id: string | null) => {
  if (openRow === id) return;
  openRow = id;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const getOpenRow = () => openRow;

// removes: the action takes this card off Today, so focus is handed on (refocus.ts). Actions that navigate leave it off.
export type RowMenuItem = { label: string; onPress: () => void; removes?: boolean };

// One Today row: thumbnail · title · subtitle · one visible verb chip · "⋯" (docs/PRO-BAR.md fix M1: buttons only, no swipes).
// The "⋯" opens "Not now" and the other actions: a native sheet where `nativeMenu` is given, otherwise a short list under the row.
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
  chip?: { label: string; a11yLabel: string; onPress: () => void; removes?: boolean };
  trailing?: ReactNode;
  onOpen: () => void;
  menu: RowMenuItem[];
  nativeMenu?: () => void;
}) {
  const p = usePalette();
  const big = useBigText();
  const id = useId();
  const open = useSyncExternalStore(subscribe, getOpenRow, getOpenRow) === id;
  const setOpen = (v: boolean) => setOpenRow(v ? id : openRow === id ? null : openRow);
  const root = useRef<unknown>(null);
  const toggle = useRef<unknown>(null);
  const native = process.env.EXPO_OS !== "web" && nativeMenu;
  // Web: Escape and a press anywhere else close the menu.
  useEffect(() => {
    if (!WEB || !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenRow(null);
      (toggle.current as { focus?: () => void } | null)?.focus?.();
    };
    const onDown = (e: Event) => {
      if (!(root.current as Node | null)?.contains(e.target as Node)) setOpenRow(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    // The menu opens under the row: bring it into view when the row sits near the bottom of the screen (docs/QA-8.md #1).
    const reveal = setTimeout(() => (root.current as HTMLElement | null)?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      clearTimeout(reveal);
    };
  }, [open]);
  useEffect(() => () => setOpenRow(openRow === id ? null : openRow), [id]);
  const webProps = WEB ? ({ dataSet: { cardRow: "" } } as object) : null;
  // When the chip opens the same place as the title (a draft's "See reply"), the title leaves the Tab order so the row
  // costs one stop, not two; it still opens on click and stays readable to a screen reader (docs/QA-8.md #7).
  const sameAsChip = !!chip && !big && chip.onPress === onOpen;
  const titleProps = WEB ? ({ dataSet: { cardTitle: "" }, ...(sameAsChip ? { tabIndex: -1 } : null) } as object) : null;
  return (
    <View ref={root as never} {...webProps} style={{ borderTopWidth: 1, borderTopColor: p.hair }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 64, paddingVertical: 8 }}>
        {thumb}
        <Pressable {...titleProps} accessibilityRole="button" accessibilityLabel={`Open ${title}`} onPress={onOpen} onLongPress={nativeMenu} style={{ flex: 1, minWidth: 140, gap: 2 }}>
          <Text numberOfLines={big ? undefined : 2} style={[text.bodyBold, { color: p.ink }]}>{title}</Text>
          <Text numberOfLines={big ? undefined : 2} style={[text.caption, { color: p.ink2 }]}>{subtitle}</Text>
        </Pressable>
        {trailing}
        {chip && !big ? <Chip label={chip.label} a11yLabel={chip.a11yLabel} onPress={() => (chip.removes && rememberCard(), chip.onPress())} /> : null}
        <Pressable
          ref={toggle as never}
          accessibilityRole="button"
          accessibilityLabel={`More for ${title}`}
          accessibilityState={{ expanded: open }}
          {...(WEB ? ({ "aria-expanded": open } as object) : null)}
          onPress={() => (native ? nativeMenu() : setOpen(!open))}
          style={({ pressed }) => ({ width: 36, height: 40, borderRadius: 18, marginRight: -6, alignItems: "center", justifyContent: "center", backgroundColor: pressed || open ? p.fill : "transparent" })}
        >
          <Text style={[text.bodyBold, { color: p.ink2, fontSize: 20, lineHeight: 22 }]}>{"⋯"}</Text>
        </Pressable>
      </View>
      {chip && big ? (
        <View style={{ alignSelf: "flex-start", paddingBottom: 8 }}>
          <Chip label={chip.label} a11yLabel={chip.a11yLabel} onPress={() => (chip.removes && rememberCard(), chip.onPress())} />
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
                if (m.removes) rememberCard();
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
