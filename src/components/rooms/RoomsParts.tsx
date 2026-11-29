import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { Keeper, KeeperFace, ShotSticker, Skeleton, SoftCard, usePalette, text, useKeeperColors, KEEPERS, keeperForRoom, space, radius } from "@/design/psst";
import { useBigLayout } from "@/lib/bigText";
import type { RoomKey } from "@/design/theme";
import { RoomWash } from "./RoomWash";
import { countLabel } from "./format";

export const ROOM_LABEL: Record<RoomKey, string> = { deadlines: "Deadlines", chats: "Chats", money: "Money", ideas: "Ideas" };
export const ROOM_KEYS: RoomKey[] = ["deadlines", "chats", "money", "ideas"];

// One keeper room as a wash tile. A null count means the query has not answered yet: a skeleton, never 0.
// due: items due within 3 days. The badge sits top-right and is left out when there are none (docs/PRO-BAR.md, feature 6).
export function RoomCard({ room, count, due = 0, onPress }: { room: RoomKey; count: number | null; due?: number; onPress: () => void }) {
  const p = usePalette();
  const id = keeperForRoom(room);
  const { main, deep } = useKeeperColors(id);
  const quiet = count === null || count === 0;
  // On a 320px-wide screen the 72px keeper covered the count line (lane S3, reflow check); a smaller one clears it.
  const keeperSize = useWindowDimensions().width < 360 ? 56 : 72;
  // Big text stacks the tiles full width (rooms.tsx), so the count can use the width up to the keeper instead of breaking
  // "screenshots" mid-word at 104px.
  const bigText = useBigLayout();
  const countText = count === null ? null : count === 0 ? "Empty for now" : countLabel(count);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${ROOM_LABEL[room]}, ${KEEPERS[id].name}, ${countText ?? "loading"}${due > 0 ? `, ${due} due soon` : ""}`}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.85 : 1 })}
    >
      <RoomWash keeper={id} muted={quiet} style={{ minHeight: 156, padding: space.l, borderRadius: radius.md, overflow: "hidden" }}>
        <Text numberOfLines={1} style={[text.title, { color: p.ink }]}>{ROOM_LABEL[room]}</Text>
        <Text style={[text.caption, { color: quiet ? p.ink2 : deep }]}>{KEEPERS[id].name}</Text>
        {countText === null ? (
          <Skeleton w={72} h={14} style={{ marginTop: space.s }} />
        ) : (
          <Text style={[text.bodyBold, { color: quiet ? p.ink2 : p.ink, marginTop: space.s, ...(bigText ? { paddingRight: keeperSize } : { maxWidth: 104 }) }]}>{countText}</Text>
        )}
        {due > 0 ? (
          <View
            accessibilityElementsHidden
            style={{ position: "absolute", top: space.m, right: space.m, paddingHorizontal: space.s, paddingVertical: space.xs / 2, borderRadius: radius.pill, backgroundColor: main }}
          >
            <Text numberOfLines={1} style={[text.label, { color: p.ink }]}>{due} due</Text>
          </View>
        ) : null}
        <View style={{ position: "absolute", right: space.s, bottom: space.s }}>
          <Keeper id={id} size={keeperSize} muted={quiet} />
        </View>
      </RoomWash>
    </Pressable>
  );
}

export function UnsortedRow({ count, newest, onPress }: { count: number; newest: { title: string; imageUrl: string | null } | null; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Unsorted, ${countLabel(count)}`}
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: p.hair }}
    >
      <ShotSticker uri={newest?.imageUrl ?? null} title={newest?.title ?? ""} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={[text.bodyBold, { color: p.ink }]}>Unsorted</Text>
        <Text style={[text.caption, { color: p.ink2 }]}>
          {count === 1 ? "1 screenshot didn't fit a room. You decide where it goes." : `${count} screenshots didn't fit a room. You decide where they go.`}
        </Text>
      </View>
      <Text aria-hidden style={[text.body, { color: p.ink2 }]}>›</Text>
    </Pressable>
  );
}

export function AllRow({ count, onPress }: { count: number; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`All screenshots, ${count}`} onPress={onPress} style={{ minHeight: 44, justifyContent: "center" }}>
      <Text style={[text.bodyBold, { color: p.ink }]}>All screenshots {count} →</Text>
    </Pressable>
  );
}

export function LimitedAccessCard({ onPress }: { onPress: () => void }) {
  const p = usePalette();
  return (
    <SoftCard style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
      <KeeperFace id="murmur" size={40} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[text.bodyBold, { color: p.ink }]}>You gave Shots some of your photos. Your rooms work with those.</Text>
        <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={[text.bodyBold, { color: p.ink, textDecorationLine: "underline" }]}>Pick more screenshots</Text>
        </Pressable>
        {process.env.EXPO_OS === "web" ? null : <Text style={[text.caption, { color: p.ink2 }]}>We only read your Screenshots album.</Text>}
      </View>
    </SoftCard>
  );
}
