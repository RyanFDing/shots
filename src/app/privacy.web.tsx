import { router } from "expo-router";
import { View } from "react-native";
import { Headline, Page } from "@/components/onboarding/page";
import { PrivacyLines } from "@/components/PrivacyLines";
import { PsstButton } from "@/design/psst";

// The web's privacy page. The iPhone's privacy.tsx walks through the Screenshots album, which the web doesn't have;
// here it is the three facts (HANDOFF rule 9, worded as docs/PRO-BAR.md M3), the last of which deletes everything.
export default function PrivacyWeb() {
  return (
    <Page
      footer={
        <View style={{ paddingTop: 8, width: "100%", maxWidth: 400, alignSelf: "center" }}>
          <PsstButton kind="outline" label="Done" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
        </View>
      }
    >
      <View style={{ flexGrow: 1, paddingTop: 24, gap: 16 }}>
        <Headline>What happens to your screenshots</Headline>
        <PrivacyLines />
      </View>
    </Page>
  );
}
