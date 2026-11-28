import { View } from "react-native";
import { CloseButton, Headline, Page } from "@/components/onboarding/page";
import { PrivacyLines } from "@/components/PrivacyLines";

// The web's privacy page. The iPhone's privacy.tsx walks through the Screenshots album, which the web doesn't have;
// here it is the three facts (HANDOFF rule 9, worded as docs/PRO-BAR.md M3), the last of which deletes everything.
export default function PrivacyWeb() {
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
      </View>
    </Page>
  );
}
