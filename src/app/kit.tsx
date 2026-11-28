import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  KEEPER_IDS,
  KEEPERS,
  Keeper,
  KeeperFace,
  KeeperLine,
  PsstButton,
  ShotSticker,
  Skeleton,
  SoftCard,
  Wash,
  fonts,
  text,
  usePalette,
} from "@/design/psst";
import { onlyWhen } from "@/components/dev/onlyWhen";
import { DEMO_FLYER, DEMO_SHOTS } from "@/lib/fixtures";
import { DEV_TOOLS } from "@/lib/dev-flags";

function KitSheet() {
  const pal = usePalette();
  const insets = useSafeAreaInsets();
  const label = { ...text.caption, color: pal.ink2, marginTop: 8 };
  return (
    <ScrollView style={{ backgroundColor: pal.paper }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: 48, gap: 16 }}>
      <Text style={{ ...text.headline, color: pal.ink }}>Kit sticker sheet.</Text>
      <Text style={label}>Keepers, rest / react / anxious</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {KEEPER_IDS.map((id) => (
          <Keeper key={id} id={id} size={84} />
        ))}
        <Keeper id="murmur" size={84} mood="react" />
        <Keeper id="tock" size={84} mood="anxious" />
        <Keeper id="mote" size={84} sticker />
        <Keeper id="penny" size={84} muted />
      </View>
      <Text style={label}>Faces</Text>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {KEEPER_IDS.map((id) => (
          <KeeperFace key={id} id={id} size={40} />
        ))}
      </View>
      <Text style={label}>Type</Text>
      <Text style={{ ...text.headlineCard, color: pal.ink }}>Tock found your Tuesday booking.</Text>
      <Text style={{ ...text.largeTitle, color: pal.ink }}>Rooms</Text>
      <Text style={{ ...text.body, color: pal.ink }}>Body 15 Figtree. $1,450.00 on Dec 1.</Text>
      <Text style={{ ...text.bodyBold, color: pal.ink, fontFamily: fonts.uiBold }}>Body bold 16</Text>
      <Text style={{ ...text.caption, color: pal.ink2 }}>Caption 13</Text>
      <Wash keeper="tock">
        <View style={{ flexDirection: "row", gap: 16 }}>
          <ShotSticker uri={DEMO_FLYER.image} title={DEMO_FLYER.title} tilt size={110} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={{ ...text.bodyBold, fontSize: 18, color: pal.ink }}>{DEMO_FLYER.title}</Text>
            <KeeperLine id="tock">{DEMO_FLYER.keeperLine}</KeeperLine>
          </View>
        </View>
      </Wash>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {DEMO_SHOTS.filter((s) => ["12-coffee-receipt", "13-order-confirmation", "18-miso-pasta", "24-blurry-meme"].includes(s.id)).map((s) => (
          <ShotSticker key={s.id} uri={s.image} title={s.title} size={80} />
        ))}
      </View>
      <PsstButton kind="filled" keeper="tock" label={DEMO_FLYER.reminderLabel} onPress={() => {}} />
      <PsstButton kind="filled" label="Continue" onPress={() => {}} />
      <PsstButton kind="outline" label="Not today" onPress={() => {}} />
      <PsstButton kind="text" label="Skip ahead" onPress={() => {}} />
      <PsstButton kind="filled" label="Disabled" disabled />
      <SoftCard>
        <Text style={{ ...text.body, color: pal.ink }}>Shots sees the 12 you picked. That works.</Text>
      </SoftCard>
      <View style={{ gap: 8 }}>
        <Skeleton w="100%" h={16} />
        <Skeleton w="60%" h={16} />
      </View>
      {KEEPER_IDS.map((id) => (
        <KeeperLine key={id} id={id} row>
          {KEEPERS[id].motto}
        </KeeperLine>
      ))}
    </ScrollView>
  );
}

export default onlyWhen(DEV_TOOLS, KitSheet);
