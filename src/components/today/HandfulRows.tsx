import { Text, View } from "react-native";
import { KeeperFace, text, usePalette } from "@/design/psst";
import { calendarLabel, rowSubtitle, type Item } from "./model";
import { Row } from "./Row";
import { Thumb } from "./Thumb";

const WEB = process.env.EXPO_OS === "web";

// The one visible verb on a row: what the primary action does, in the same words as the hero button.
const verb = (item: Item) => (item.actions.primary === "remind" ? (WEB ? (item.keeper === "penny" ? calendarLabel(true) : "Add to Calendar") : "Remind me") : item.actions.primary === "see" ? "See it" : item.actions.primary === "done" ? "Done" : "Keep");
// The chip is a short word so the title keeps the row; the full verb stays as the accessibility label.
const chipVerb = (item: Item) => (item.actions.primary === "remind" ? (WEB ? "To Calendar" : "Remind") : verb(item));

export function HandfulRows({
  rows,
  now,
  tz,
  title,
  onOpen,
  onPrimary,
  onSkip,
  onMenu,
  onRemove,
}: {
  rows: Item[];
  now: number;
  tz: number;
  title?: string;
  onOpen: (item: Item) => void;
  onPrimary: (item: Item) => void;
  onSkip: (item: Item) => void;
  onMenu: (item: Item) => void;
  // The web's inline menu has no native sheet, so it lists the delete itself.
  onRemove?: (item: Item) => void;
}) {
  const p = usePalette();
  if (rows.length === 0) return null;
  return (
    <View>
      {title ? (
        <Text accessibilityRole="header" aria-level={2} style={[text.label, { color: p.ink2, marginBottom: 8 }]}>{title}</Text>
      ) : null}
      {rows.map((item) => (
        <Row
          key={item.id}
          thumb={<Thumb uri={item.imageUrl} title={item.title} width={48} height={48} round={6} />}
          title={item.title}
          subtitle={rowSubtitle(item, now, tz)}
          chip={item.handled ? undefined : { label: chipVerb(item), a11yLabel: `${verb(item)}: ${item.title}`, onPress: () => onPrimary(item), removes: item.actions.primary === "done" }}
          trailing={item.handled ? <KeeperFace id={item.keeper} size={28} muted /> : undefined}
          onOpen={() => onOpen(item)}
          nativeMenu={() => onMenu(item)}
          menu={[
            { label: "Not now", onPress: () => onSkip(item), removes: true },
            { label: "Open", onPress: () => onOpen(item) },
            ...(onRemove ? [{ label: "Delete from Shots", onPress: () => onRemove(item), removes: true }] : []),
          ]}
        />
      ))}
      <View style={{ borderTopWidth: 1, borderTopColor: p.hair }} />
    </View>
  );
}
