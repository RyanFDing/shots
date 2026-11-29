import * as Haptics from "expo-haptics";
import { Stack } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { CloseButton } from "@/components/onboarding/page";
import { DeleteSheet } from "@/components/privacy/DeleteSheet";
import { FlowStep } from "@/components/privacy/FlowStep";
import { Toast } from "@/components/privacy/Toast";
import { KEEPER_IDS, KEEPERS, PsstButton, SoftCard, fonts, text, usePalette } from "@/design/psst";
import { KeeperAvatar } from "@/design/keepers-v2";
import { AUTO_READ_NOT_SAVED, useDeleteEverything } from "@/lib/delete-everything";

const STEPS = [
  { symbol: "photo.on.rectangle", title: "Your Screenshots album", caption: "We only read your Screenshots album." },
  { symbol: "server.rack", title: "Our server", caption: "Screenshots are sent to our server and an AI model to be read." },
  { symbol: "text.viewfinder", title: "An AI model reads it", caption: "It looks at what's on the screen, like a date, a name or an amount." },
  { symbol: "tray.full", title: "Filed into rooms by a keeper", caption: "One of four keepers puts it in their room, so you can find it later." },
] as const;

export default function Privacy() {
  const pal = usePalette();
  const reduce = useReducedMotion();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const deleteEverything = useDeleteEverything();

  function openSheet() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSheetOpen(true);
  }

  function cancel() {
    void Haptics.selectionAsync();
    setSheetOpen(false);
  }

  async function confirm() {
    setSheetOpen(false);
    const { deleted, autoReadOffSaved } = await deleteEverything();
    void Haptics.notificationAsync(deleted ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
    if (deleted && !autoReadOffSaved) return Alert.alert("Deleting, but one setting didn't save", AUTO_READ_NOT_SAVED);
    // Short enough to read before the toast goes (2.8 s): the server deletes in passes, so it says it has started (REVIEW-NATIVE pass 3).
    setToast(deleted ? "Deleting everything now." : "Couldn't delete. Check your connection and try again.");
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "What happens to your screenshots",
          headerLargeTitle: true,
          headerLargeTitleShadowVisible: false,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
          headerTintColor: pal.ink,
          headerStyle: { backgroundColor: pal.paper },
          headerLargeStyle: { backgroundColor: pal.paper },
          headerTitleStyle: { fontFamily: fonts.uiBold, color: pal.ink },
          // Opened from the Settings sheet, so iOS shows this as its own modal, whose header has no back arrow
          // (expo-router gives a route with no presentation above a sheet presentation "modal"). Close is the way back.
          headerRight: () => <CloseButton />,
          headerLargeTitleStyle: { fontFamily: fonts.uiBold, color: pal.ink },
        }}
      />
      <ScrollView
        style={{ flex: 1, backgroundColor: pal.paper }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 20, paddingBottom: 64, gap: 28 }}
      >
        <Text maxFontSizeMultiplier={2} style={[text.lead, { color: pal.ink2 }]}>
          {"Here's the path a screenshot takes, from your phone to its room."}
        </Text>

        <View>
          {STEPS.map((s, i) => (
            <FlowStep key={s.title} index={i} symbol={s.symbol} title={s.title} caption={s.caption} last={i === STEPS.length - 1}>
              {i === STEPS.length - 1 && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 10 }}>
                  {KEEPER_IDS.map((id) => (
                    <View key={id} style={{ alignItems: "center", gap: 4, width: 64 }}>
                      <KeeperAvatar name={id} size={40} />
                      <Text maxFontSizeMultiplier={1.6} numberOfLines={1} style={[text.caption, { color: pal.ink2 }]}>
                        {KEEPERS[id].name.split(" ")[0]}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </FlowStep>
          ))}
        </View>

        <Animated.View entering={reduce ? undefined : FadeIn.delay(150 + STEPS.length * 140).duration(420)} style={{ gap: 20 }}>
          <SoftCard style={{ gap: 6 }}>
            <Text maxFontSizeMultiplier={2} style={[text.bodyBold, { color: pal.ink }]}>
              {"We don't sell your data."}
            </Text>
            <Text maxFontSizeMultiplier={2} style={[text.body, { color: pal.ink2 }]}>
              Delete everything anytime in Settings.
            </Text>
          </SoftCard>
          <PsstButton kind="outline" danger label="Delete everything" onPress={openSheet} />
        </Animated.View>
      </ScrollView>

      <DeleteSheet visible={sheetOpen} onCancel={cancel} onConfirm={confirm} />
      {toast && <Toast message={toast} onHide={hideToast} />}
    </>
  );
}
