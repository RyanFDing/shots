import { useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { KEEPERS, KeeperFace, keeperForRoom, PsstButton, text, usePalette } from "@/design/psst";
import { ROOM_KEYS, ROOM_LABEL } from "./RoomsParts";
import type { RoomKey } from "@/design/theme";

const BLURB: Record<RoomKey, string> = { deadlines: "keeps your deadlines", chats: "keeps your chats", money: "keeps your money", ideas: "keeps your ideas" };

// A quick choice, so a sheet: the native page sheet on iOS, a plain modal elsewhere.
export function MoveSheet({ visible, current, onClose, onMove }: { visible: boolean; current: string; onClose: () => void; onMove: (room: RoomKey) => void }) {
  const reduce = useReducedMotion();
  const p = usePalette();
  const [picked, setPicked] = useState<RoomKey | null>(null);
  const target = picked && picked !== current ? picked : null;
  const web = process.env.EXPO_OS === "web";
  const radios = useRef<Partial<Record<RoomKey, unknown>>>({});
  const selected = picked ?? (ROOM_KEYS.includes(current as RoomKey) ? (current as RoomKey) : ROOM_KEYS[0]);
  // Web: arrow keys move the choice (and focus) within the group, which has one Tab stop (the selected radio).
  const onRadioKey = (e: { key: string; preventDefault: () => void }) => {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = ROOM_KEYS[(ROOM_KEYS.indexOf(selected) + step + ROOM_KEYS.length) % ROOM_KEYS.length];
    setPicked(next);
    (radios.current[next] as { focus?: () => void } | null | undefined)?.focus?.();
  };
  return (
    <Modal aria-label="Move to another room" aria-modal visible={visible} animationType={reduce ? "none" : "slide"} presentationStyle="pageSheet" onRequestClose={onClose} onDismiss={() => setPicked(null)}>
      <View style={{ flex: 1, backgroundColor: p.paper }}>
      <View style={{ flex: 1, width: "100%", maxWidth: 560, alignSelf: "center", padding: 16, paddingTop: 24, paddingBottom: 32, gap: 8 }}>
        <Text maxFontSizeMultiplier={1.84} accessibilityRole="header" aria-level={2} style={[text.headlineCard, { color: p.ink, marginBottom: 8 }]}>
          Move to another room
        </Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Room" style={{ gap: 8 }}>
        {ROOM_KEYS.map((room) => {
          const id = keeperForRoom(room);
          const on = (picked ?? current) === room;
          return (
            <Pressable
              key={room}
              ref={(node) => {
                radios.current[room] = node;
              }}
              {...(web ? ({ tabIndex: room === selected ? 0 : -1, onKeyDown: onRadioKey } as object) : null)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              // react-native-web doesn't map accessibilityState.checked to ARIA (QA-4 #1).
              aria-checked={on}
              onPress={() => setPicked(room)}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, borderTopWidth: 1, borderColor: p.hair }}
            >
              <KeeperFace id={id} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={[text.bodyBold, { color: p.ink }]}>{ROOM_LABEL[room]}</Text>
                <Text style={[text.caption, { color: p.ink2 }]}>
                  {KEEPERS[id].name} · {room === current ? "where it is now" : BLURB[room]}
                </Text>
              </View>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on ? p.ink : p.hair2, alignItems: "center", justifyContent: "center" }}>
                {on ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: p.ink }} /> : null}
              </View>
            </Pressable>
          );
        })}
        </View>
        <Text style={[text.caption, { color: p.ink2, borderTopWidth: 1, borderColor: p.hair, paddingTop: 12 }]}>{"It stays where you put it. Shots won't move it back."}</Text>
        <View style={{ flex: 1 }} />
        <PsstButton kind="filled"
          label={target ? `Move to ${ROOM_LABEL[target]}` : "Pick a room"}
          disabled={target === null}
          onPress={() => {
            if (!target) return;
            onMove(target);
            setPicked(null);
          }}
        />
        <PsstButton kind="text" label="Cancel" onPress={onClose} />
      </View>
      </View>
    </Modal>
  );
}
