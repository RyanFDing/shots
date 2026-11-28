import { router } from "expo-router";
import { useEffect } from "react";
import { Linking, View } from "react-native";
import { PsstButton } from "@/design/psst";
import { CloseButton, Headline, Page } from "@/components/onboarding/page";
import { PrivacyLines } from "@/components/PrivacyLines";

// The web's privacy page. The iPhone's privacy.tsx walks through the Screenshots album, which the web doesn't have;
// here it is the three facts (HANDOFF rule 9, worded as docs/PRO-BAR.md M3), the last of which deletes everything.
export default function PrivacyWeb() {
  // Web: Escape closes the sheet, like the × button.
  useEffect(() => {
    if (process.env.EXPO_OS !== "web") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (router.canGoBack()) router.back();
        else router.replace("/today");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Page>
      <View style={{ gap: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Headline>What happens to your screenshots</Headline>
          </View>
          <CloseButton />
        </View>
        <PrivacyLines />
        {/* A question about privacy needs somewhere to go. Issues are public, so the label says nothing about sending data. */}
        <View style={{ alignSelf: "flex-start" }}>
          <PsstButton kind="text" label="Ask a question" onPress={() => void Linking.openURL("https://github.com/RyanFDing/shots/issues")} />
        </View>
      </View>
    </Page>
  );
}
