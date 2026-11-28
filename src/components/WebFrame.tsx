import { Platform, useWindowDimensions, View } from "react-native";
import { usePalette } from "@/design/psst";

// On a wide browser window the app sits in a phone-width column in the middle, the way it was designed,
// instead of stretching every card across the screen. Phones and the iPhone app are unaffected.
const COLUMN = 560;

export function WebFrame({ children }: { children: React.ReactNode }) {
  const p = usePalette();
  const { width } = useWindowDimensions();
  if (Platform.OS !== "web") return <>{children}</>;
  // The app's one <main> landmark on the web, at phone width too.
  if (width <= COLUMN + 40)
    return (
      <View role="main" style={{ flex: 1 }}>
        {children}
      </View>
    );
  return (
    <View style={{ flex: 1, backgroundColor: p.paper }}>
      <View role="main" style={{ flex: 1, width: "100%", maxWidth: COLUMN, alignSelf: "center", backgroundColor: p.paper, borderLeftWidth: 1, borderRightWidth: 1, borderColor: p.hair, overflow: "hidden" }}>
        {children}
      </View>
    </View>
  );
}
