import { router } from "expo-router";
import { View } from "react-native";
import { Footnote, Headline, KeeperRow, Lead, Page } from "@/components/onboarding/page";
import { PsstButton } from "@/design/psst";
import { enterSampleMode, NO_BACKEND } from "@/lib/sample-mode";

// The first screen a friend sees from a link. Sample screenshots first, so they see what Shots does before
// handing over anything of their own. Without a backend the site is sample-only and says so.
export default function WelcomeWeb() {
  return (
    <Page
      footer={
        <View style={{ gap: 10, paddingTop: 8 }}>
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
      <View style={{ flexGrow: 1, justifyContent: "center", gap: 28 }}>
        <KeeperRow size={76} />
        <View style={{ gap: 12 }}>
          <Headline large>Shots. You saved these for a reason.</Headline>
          <Lead>Shots reads your screenshots, files them into four rooms, and brings back the few that matter today.</Lead>
        </View>
      </View>
    </Page>
  );
}
