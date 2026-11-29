import { Linking, View } from "react-native";
import { PsstButton } from "@/design/psst";
import { CloseButton, Headline, Page } from "@/components/onboarding/page";
import { PrivacyLines } from "@/components/PrivacyLines";
import { useEscapeClose } from "@/lib/useEscapeClose";

// The web's privacy page. The iPhone's privacy.tsx walks through the Screenshots album, which the web doesn't have;
// here it is the three facts (HANDOFF rule 9, worded as docs/PRO-BAR.md M3), the last of which deletes everything.
export default function PrivacyWeb() {
  // Web: Escape closes the sheet, like the × button.
  useEscapeClose();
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
          <PsstButton kind="text" label="Ask a question" style={{ paddingHorizontal: 0 }} onPress={() => void Linking.openURL("https://github.com/RyanFDing/shots/issues")} />
        </View>
      </View>
    </Page>
  );
}
