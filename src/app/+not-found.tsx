import { router } from "expo-router";
import { View } from "react-native";
import { Headline, KeeperRow, Lead, Page } from "@/components/onboarding/page";
import { PsstButton } from "@/design/psst";

// An address that isn't a Shots screen (instead of Expo Router's default "Unmatched Route" page).
export default function NotFound() {
  return (
    <Page
      footer={
        <View style={{ paddingTop: 8, width: "100%", maxWidth: 400, alignSelf: "center" }}>
          <PsstButton kind="filled" label="Go to Shots" onPress={() => router.replace("/")} />
        </View>
      }
    >
      <View style={{ flexGrow: 1, justifyContent: "center", gap: 20 }}>
        <KeeperRow muted size={56} />
        <Headline>There&apos;s nothing at this address.</Headline>
        <Lead>The link may be old or mistyped.</Lead>
      </View>
    </Page>
  );
}
