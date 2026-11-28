import { Pressable, Text, View } from "react-native";
import { fonts, KeeperFace, KeeperLine, radius, space, text, useKeeperColors, usePalette, Wash } from "@/design/psst";
import { useBigText } from "@/lib/bigText";
import { PrimaryButton, TextButton } from "./Buttons";
import { Thumb } from "./Thumb";
import { actionsFor, clockLabel, dateLabel, headline, heroLine, sourceLine, type Item } from "./model";

export function Headline({ item, now, tz }: { item: Item; now: number; tz: number }) {
  const p = usePalette();
  const big = useBigText();
  const h = headline(item, now, tz);
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.m }}>
      {big ? null : (
        // The headline already starts with the keeper's name: the face is decoration, hidden from screen readers.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: 32, height: 32 }}>
          <KeeperFace id={item.keeper} size={32} reaction="filed" reactionKey={item.section === "justIn" && !item.handled ? item.id : undefined} />
        </View>
      )}
      {/* The visible text keeps words together with invisible joiners; screen readers get it plain (docs/A11Y-2.md). */}
      <Text accessibilityRole="header" aria-level={1} accessibilityLabel={`${h.name} ${h.rest}`.replace(/\u2060/g, "").replace(/\u00a0/g, " ")} style={[text.headline, { flex: 1, color: p.ink }]}>
        {`${h.name} ${h.rest}`}
      </Text>
    </View>
  );
}

export function FocusCard({
  item,
  now,
  tz,
  onOpen,
  onPrimary,
  onSecondary,
  onRemoveReading,
}: {
  item: Item;
  now: number;
  tz: number;
  onOpen: () => void;
  onPrimary: () => void;
  onSecondary: () => void;
  onRemoveReading: () => void;
}) {
  const p = usePalette();
  const big = useBigText();
  const c = useKeeperColors(item.keeper);
  const a = actionsFor(item, now, tz);
  return (
    <View style={{ gap: space.m }}>
      <Wash keeper={item.keeper} style={{ flexDirection: big ? "column" : "row", gap: space.l, alignItems: "flex-start", borderRadius: radius.lg }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.title}`} onPress={onOpen}>
          <Thumb uri={item.imageUrl} title={item.title} width={96} height={128} />
        </Pressable>
        <View style={{ flex: big ? undefined : 1, gap: space.s, alignSelf: big ? "stretch" : undefined }}>
          {item.section === "justIn" ? (
            <View style={{ alignSelf: "flex-start", backgroundColor: p.white, borderRadius: radius.pill, paddingHorizontal: space.m, paddingVertical: space.xs }}>
              <Text style={[text.caption, { color: p.ink, fontFamily: fonts.uiBold }]}>{`Just in · ${clockLabel(item.takenAt, tz)}`}</Text>
            </View>
          ) : null}
          <Text style={[text.title, { color: p.ink }]}>{item.title}</Text>
          {item.date ? <Text style={[text.bodyBold, { color: c.deep }]}>{dateLabel(item.date.when)}</Text> : null}
          {heroLine(item) ? <KeeperLine id={item.keeper}>{heroLine(item)!}</KeeperLine> : null}
          <Text style={[text.caption, { color: p.ink2 }]}>{sourceLine(item)}</Text>
          {item.section === "justIn" ? (
            <Pressable accessibilityRole="button" onPress={onRemoveReading} style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}>
              <Text style={[text.caption, { color: p.ink2, fontFamily: fonts.uiBold, textDecorationLine: "underline" }]}>{process.env.EXPO_OS === "web" ? "Wrong? Fix it" : "Remove this reading"}</Text>
            </Pressable>
          ) : null}
        </View>
      </Wash>
      <PrimaryButton keeper={item.keeper} label={a.primary} onPress={onPrimary} />
      <Text style={[text.caption, { color: p.ink2, textAlign: "center" }]}>{a.note}</Text>
      <TextButton label={a.secondary} onPress={onSecondary} />
    </View>
  );
}
