import { Redirect } from "expo-router";
import { LoadingView } from "@/components/state-views";
import { SAMPLE_MODE } from "@/lib/sample-mode";
import { useImportStarted } from "@/lib/sync";

// Web entry: sample mode and returning people go to Today; everyone else meets the web welcome.
// (The iPhone entry in index.tsx routes by Photos permission, which the web does not have.)
export default function Entry() {
  const { started } = useImportStarted();
  if (SAMPLE_MODE) return <Redirect href="/today" />;
  if (started === null) return <LoadingView label="Loading…" />;
  return <Redirect href={started ? "/today" : "/welcome"} />;
}
