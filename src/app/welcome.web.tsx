import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Footnote, KeeperRow, Page } from "@/components/onboarding/page";
import { fonts, KEEPER_IDS, PsstButton, ShotSticker, text, useKeeperColors, usePalette } from "@/design/psst";
import { DEMO_FLYER } from "@/lib/fixtures";
import { enterSampleMode, NO_BACKEND } from "@/lib/sample-mode";

// The first screen a friend sees from a link (docs/PRO-BAR.md, order 2 and fix B3): what Shots does, the four
// rooms, and one working sample card, before anything is asked of them. The whole card opens sample Today.

const ROOM_LABEL = { tock: "Deadlines", murmur: "Chats", penny: "Money", mote: "Ideas" } as const;

function RoomPill({ id }: { id: (typeof KEEPER_IDS)[number] }) {
  const c = useKeeperColors(id);
  return (
    <View style={{ backgroundColor: c.tint, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={[text.caption, { fontFamily: fonts.uiBold, color: c.deep }]}>{ROOM_LABEL[id]}</Text>
    </View>
  );
}

// A static Today card for one sample screenshot, drawn like the real one.
function SampleCard() {
  const p = usePalette();
  const c = useKeeperColors("tock");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="See it work: open Today with sample screenshots"
      onPress={enterSampleMode}
      style={({ pressed }) => ({ backgroundColor: c.tint, borderRadius: 24, padding: 16, gap: 14, opacity: pressed ? 0.9 : 1 })}
    >
      <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
        <ShotSticker uri={DEMO_FLYER.image} title={DEMO_FLYER.title} size={96} tilt />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[text.caption, { color: p.ink2 }]}>Sample · from a screenshot</Text>
          <Text style={{ fontFamily: fonts.uiBold, fontSize: 20, lineHeight: 26, color: p.ink }}>{DEMO_FLYER.title}</Text>
          <Text style={[text.bodyBold, { color: c.deep }]}>{`Sign-up closes ${DEMO_FLYER.closes}`}</Text>
          <Text style={[text.voice, { color: c.deep }]}>Closes Friday. I already started worrying for you.</Text>
        </View>
      </View>
      <View pointerEvents="none" style={{ minHeight: 48, borderRadius: 10, backgroundColor: p.ink, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: fonts.uiBold, fontSize: 16, color: p.paper }}>See it work</Text>
      </View>
    </Pressable>
  );
}

export default function WelcomeWeb() {
  const p = usePalette();
  return (
    <Page
      footer={
        <View style={{ gap: 10, paddingTop: 12, width: "100%", maxWidth: 400, alignSelf: "center" }}>
          <PsstButton kind="filled" label="Try it with sample screenshots" onPress={enterSampleMode} />
          {NO_BACKEND ? (
            <Footnote>Sample screenshots only for now. Nothing of yours is read.</Footnote>
          ) : (
            <>
              <PsstButton kind="outline" label="Use my own screenshots" onPress={() => router.push("/bring")} />
              <Footnote>No app to install and no sign-up.</Footnote>
            </>
          )}
        </View>
      }
    >
      <View style={{ flexGrow: 1, justifyContent: "center", gap: 24, paddingVertical: 16, width: "100%", maxWidth: 480, alignSelf: "center" }}>
        <KeeperRow size={64} />
        <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" aria-level={1} style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 44, letterSpacing: -0.8, color: p.ink }}>
            Shots. You saved these for a reason.
          </Text>
          <Text style={[text.lead, { color: p.ink2 }]}>Shots reads your screenshots and brings back what&apos;s due: deadlines, bills, replies you owe.</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {KEEPER_IDS.map((id) => (
              <RoomPill key={id} id={id} />
            ))}
          </View>
        </View>
        <SampleCard />
      </View>
    </Page>
  );
}
