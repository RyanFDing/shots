import { Redirect } from "expo-router";

// Recovery links open the web app (recover.web.tsx). The iPhone app keeps its library in the keychain instead.
export default function Recover() {
  return <Redirect href="/" />;
}
